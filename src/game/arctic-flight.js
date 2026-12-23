// The flight to Rovaniemi and back, seen from your seat. The cabin is a real
// room (core/arctic-cabin.js), so friends aboard see each other (Yozi 12-23
// "친구들이랑 같이 탈 수도 있잖아, 같이 보이게 하면 더 좋고"). A plane leaves on every
// half minute of the clock: whoever boards for the same one takes off and lands
// together, with nothing sent over the net. Order: waiting at the gate → the
// take-off (game/arctic.js fly) → above the clouds (a drink, the aurora) → the
// landing. "Skip" goes straight there.
import { L, fmt } from '../ui/pocha-ui.js';
import { showBubble } from '../core/players.js';
import { pickSeat, FILLED } from '../core/arctic-cabin.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const FLIGHT_TEXT = {
  out: N('MODU AIR MA 1225 · to Rovaniemi', '모두에어 MA 1225 · 로바니에미행', 'MODU AIR MA 1225・ロヴァニエミ行き', 'MODU AIR MA 1225・飞往罗瓦涅米'),
  home: N('MODU AIR MA 1226 · to Gimpo', '모두에어 MA 1226 · 김포행', 'MODU AIR MA 1226・金浦行き', 'MODU AIR MA 1226・飞往金浦'),
  leaves: N('Departs in {n}s', '출발까지 {n}초', '出発まで{n}秒', '{n}秒后出发'),
  lands: N('Lands in {n}s', '도착까지 {n}초', '到着まで{n}秒', '{n}秒后到达'),
  wait: N('📢 Welcome aboard! Friends who board before departure fly with you.', '📢 탑승을 환영합니다! 출발 전에 타는 친구는 같이 날아가요.', '📢 ご搭乗ありがとうございます！出発までに乗ったお友だちと一緒に飛びます。', '📢 欢迎登机！出发前登机的朋友会和你一起飞。'),
  cruise: N('📢 Seat belts off. A drink is on its way.', '📢 안전벨트를 풀어도 좋아요. 곧 음료를 드릴게요.', '📢 シートベルトを外しても大丈夫です。お飲み物をお持ちします。', '📢 可以解开安全带了，饮料马上就来。'),
  aurora: N('📢 This is your captain. Look out of the window: the northern lights!', '📢 기장입니다. 창밖을 보세요, 오로라예요!', '📢 機長です。窓の外をご覧ください、オーロラです！', '📢 我是机长。请看窗外，是极光！'),
  landing: N('📢 We are about to land. Please take your seats.', '📢 곧 착륙합니다. 자리에 앉아 주세요.', '📢 まもなく着陸します。お席にお着きください。', '📢 即将降落，请回到座位。'),
  drink: N('What would you like to drink?', '음료는 뭘로 드릴까요?', 'お飲み物は何になさいますか？', '您想喝点什么？'),
  enjoy: N('Here you are. Enjoy!', '여기 있어요. 맛있게 드세요!', 'どうぞ。ごゆっくり！', '给您，请慢用！'),
  full: N('Your hands are full! I will leave it on your tray.', '손에 든 게 있네요! 테이블에 놓아 드릴게요.', 'お手がふさがっていますね。テーブルに置いておきます。', '您手里拿着东西呢！我放在小桌板上。'),
  crew: N('Cabin crew', '승무원', '客室乗務員', '乘务员'),
  skip: N('Arrive now', '바로 도착', 'すぐ到着', '直接到达'),
  off: N('Get off', '내리기', '降りる', '下飞机'),
  room: N('MODU AIR cabin', '모두에어 기내', 'MODU AIR 機内', 'MODU AIR 机舱'),
};
export const DRINKS = [
  { e: '☕', name: N('Coffee', '커피', 'コーヒー', '咖啡') },
  { e: '🍫', name: N('Hot chocolate', '핫초코', 'ホットチョコ', '热可可') },
  { e: '🫐', name: N('Blueberry juice', '블루베리 주스', 'ブルーベリージュース', '蓝莓汁') },
  { e: '💧', name: N('Water', '물', 'お水', '水') },
];

// ---- the timetable: ms after a departure ----
export const EVERY = 30000, LAST_CALL = 6000; // a plane every 30 s; boarding for it closes 6 s before
export const TAKEOFF = 3600, CRUISE = 19000, LANDING = 3000;
// The plane you catch if you board at `now`.
export const departure = (now) => Math.ceil((now + LAST_CALL) / EVERY) * EVERY;
// Where a flight that leaves at `dep` is at `now`: { phase, at: ms into it, left: ms to its end }.
export function phaseAt(now, dep) {
  const t = now - dep;
  if (t < 0) return { phase: 'gate', at: 0, left: -t };
  if (t < TAKEOFF) return { phase: 'takeoff', at: t, left: TAKEOFF - t };
  if (t < TAKEOFF + CRUISE) return { phase: 'cruise', at: t - TAKEOFF, left: TAKEOFF + CRUISE - t };
  return { phase: 'landing', at: t - TAKEOFF - CRUISE, left: 0 };
}

// A slim strip low on the screen: you and the window stay in view.
const STYLE = `
.fly-hud { position: fixed; left: 50%; bottom: calc(142px + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 6; width: max-content; max-width: min(94vw, 620px); padding: 6px 8px 6px 14px; border-radius: 14px; background: rgba(13,26,48,.82); color: #fff; font-weight: 700; font-size: 14px; }
.fly-hud .top { display: flex; gap: 10px; align-items: center; justify-content: space-between; }
.fly-hud .dr { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.fly-hud .dr:not(:empty) { margin-top: 6px; }
.fly-hud button { flex: none; font: inherit; font-weight: 800; font-size: 13px; padding: 6px 11px; border: 0; border-radius: 999px; background: #ffd84a; color: #12304f; cursor: pointer; touch-action: manipulation; }
.fly-hud .top button { background: rgba(255,255,255,.2); color: #fff; }
`;

// game: { el, toast, sfx, labels, makeNpc, placeLabels, flying(), fly(back, mid, done,
// part), peopleHere() (other players' positions in this room), serve(name) (a
// cup in the hand; false: hands full), room(), seated(), sitDown(seat),
// enter(store), swap(store) (into the village, the gate staying behind it),
// offPlane() (to the gate), village, arrived(back), colors, myId, cam }.
export function createFlight(game) {
  const { el } = game;
  const store = (id, homeward) => ({ id, category: 'play', workshop: 'aircabin', size: 'aircabin', homeward, colors: game.colors, products: [], name: FLIGHT_TEXT.room, back: FLIGHT_TEXT.off });
  const OUT = store('arctic-cabin-out', false), HOME = store('arctic-cabin-home', true);
  const crews = new WeakMap(); // cabin scene → its crew and passengers
  const S = { crew: null };
  if (!document.getElementById('arctic-flight-style')) { const st = el('style'); st.id = 'arctic-flight-style'; st.textContent = STYLE; document.head.append(st); }
  let F = null; // my flight: { back, dep, phase, said, seatT, hud, … }

  function hud() {
    if (F.hud) return F.hud;
    const box = el('div', 'fly-hud'), msg = el('div'), extra = el('div', 'dr'), skip = el('button', null, '⏩ ' + L(FLIGHT_TEXT.skip));
    skip.onclick = () => land();
    const top = el('div', 'top'); top.append(msg, skip);
    box.append(top, extra);
    document.body.append(box);
    return (F.hud = { box, msg, extra });
  }
  const tell = (text) => { hud().msg.textContent = L(text); };
  const announce = (key) => { if (F.said === key) return; F.said = key; tell(FLIGHT_TEXT[key]); game.sfx?.arrivalChime?.(); };
  function leave() { F?.hud?.box.remove(); if (F?.dist && game.cam) game.cam.dist = F.dist; F = null; for (const c of [S.crew].filter(Boolean)) hide(c); S.crew = null; }
  const hide = (c) => { c.host.tag.style.display = 'none'; if (c.host.bubble) c.host.bubble.style.display = 'none'; };

  function board(back) {
    leave();
    F = { back, dep: departure(Date.now()), said: '', at: performance.now(), sat: false, mine: null, look: 3500, dist: game.cam?.dist, hud: null, drink: false, landing: false };
    (back ? game.swap : game.enter)(back ? HOME : OUT);
  }
  // Out of the plane at the other end, under the landing.
  function land() {
    if (!F || F.landing || game.flying()) return; // (flying: the take-off is still on screen, after a hidden tab)
    const { back } = F;
    F.landing = true;
    F.hud?.box.remove(); F.hud = null;
    game.fly(back, () => { leave(); if (back) game.offPlane(); else game.swap(game.village); }, () => game.arrived(back), { from: 0.64, to: 1, ms: LANDING });
  }
  // The room's Exit button: off again while still at Gimpo's gate, else straight there.
  function exit() {
    if (!F || F.landing) return;
    if (!F.back && phaseAt(Date.now(), F.dep).phase === 'gate') { leave(); game.offPlane(); } else land();
  }

  // Seated, seen from the aisle with the window behind you.
  function sit(seat) {
    game.sitDown({ ...seat, sky: { yaw: -seat.cabin.side * 1.35, pitch: 0.06 } });
    if (game.cam) game.cam.dist = seat.cabin.window ? 3.9 : 3;
  }
  function crewOf(room) {
    let c = crews.get(room.scene);
    if (c) return c;
    const host = game.makeNpc('💁 ' + L(FLIGHT_TEXT.crew), { model: 'suit-navy', skirt: null, head: null, hatPatch: null, face: null, back: null, tee: null, neck: null, hair: 'espresso' });
    host.labelY = 1.75; host.ch.root.position.set(0, 0, 7.4); host.ch.root.rotation.y = Math.PI;
    const others = FILLED.map((s) => { const n = game.makeNpc('', {}); n.tag.remove(); n.ch.root.position.set(s.x, 0, s.z); n.ch.root.rotation.y = 0; return n; });
    room.scene.add(host.ch.root, ...others.map((n) => n.ch.root));
    crews.set(room.scene, (c = { host, others }));
    return c;
  }
  function offerDrink(c) {
    if (F.drink) return;
    F.drink = true;
    showBubble(c.host, game.labels, L(FLIGHT_TEXT.drink), 6000, 'chat npc-say');
    const row = el('div');
    for (const d of DRINKS) {
      const b = el('button', null, `${d.e} ${L(d.name)}`);
      b.onclick = () => {
        F?.hud?.extra.replaceChildren();
        const got = game.serve(d.name.en === 'Water' ? 'Water' : L(d.name));
        showBubble(c.host, game.labels, L(got ? FLIGHT_TEXT.enjoy : FLIGHT_TEXT.full), 4000, 'chat npc-say');
        game.sfx?.plip?.();
      };
      row.append(b);
    }
    hud().extra.replaceChildren(...row.children);
  }

  function tick(dt, p, room, camera, w, h) {
    const cabin = room?.airCabin;
    if (!cabin) { if (F && !F.landing && S.crew) leave(); return; }
    if (!F) return;
    const c = (S.crew = crewOf(room)), now = Date.now(), q = phaseAt(now, F.dep), flying = q.phase !== 'gate';
    // A seat, a moment after boarding (by then the others aboard are in): beside a friend, or by a window.
    const aboard = performance.now() - F.at;
    if (!F.sat && aboard > 1100) {
      F.sat = true;
      const s = pickSeat(game.peopleHere?.() || []), seat = room.seats.find((o) => o.cabin === s);
      if (seat) { F.mine = s; sit(seat); }
    }
    // Two who boarded together both took a window (or the same seat): the later id moves over
    // beside the other. Looked at again until take-off, as a friend on a slow net shows up late;
    // not once you have picked a seat yourself.
    if (aboard > F.look && !flying && F.mine && game.seated()?.cabin === F.mine) {
      F.look = aboard + 1200;
      const all = game.peopleHere?.() || [], me = F.mine;
      const by = (o, far) => Math.sign(o.x) === me.side && Math.abs(o.z - me.z) < 0.6 && Math.abs(o.x - me.x) < far;
      const before = all.filter((o) => String(o.id) < String(game.myId)).sort((a, b) => (String(a.id) < String(b.id) ? -1 : 1)), first = before[0];
      const s = first && (before.some((o) => by(o, 0.5)) || !all.some((o) => by(o, 2))) && pickSeat([first, ...all]), seat = s && room.seats.find((o) => o.cabin === s);
      if (seat && Math.abs(s.z - first.z) < 0.6) { F.mine = s; sit(seat); }
    }
    if (F.landing) return;
    if (q.phase === 'gate') { if (!F.said) announce('wait'); }
    else if (q.phase === 'takeoff') { if (!F.up) { F.up = true; game.fly(F.back, null, null, { from: 0, to: 0.42, ms: Math.max(600, q.left) }); } }
    else if (q.phase === 'cruise') {
      if (q.at < 6500) announce('cruise'); else if (q.at < CRUISE - 3500) announce('aurora'); else announce('landing');
      if (q.at > 1500 && !F.drink) offerDrink(c);
      if (q.at > 11500 && F.hud) F.hud.extra.replaceChildren();
    } else { land(); return; }
    hud();
    const cruise = q.phase === 'cruise', near = cruise ? Math.min(1, q.at / 1500) * (1 - Math.min(1, Math.max(0, q.at - 9500) / 2500)) : 0;
    const secs = Math.ceil((q.phase === 'gate' ? q.left : Math.max(0, F.dep + TAKEOFF + CRUISE - now)) / 1000);
    const line = `${L(F.back ? FLIGHT_TEXT.home : FLIGHT_TEXT.out)}  ·  ${fmt(L(flying ? FLIGHT_TEXT.lands : FLIGHT_TEXT.leaves), { n: secs })}`;
    cabin.update({ dt, t: now / 1000 % 1000, flying, camera, line, k: flying ? Math.min(1, 0.08 + 0.84 * (now - F.dep) / (TAKEOFF + CRUISE)) : 0,
      glow: cruise ? Math.min(1, Math.max(0, q.at - 4500) / 3000) * Math.min(1, q.left / 2500) : 0 });
    // The crew: at the front; down the aisle to your row with the drinks, and back.
    const r = c.host.ch.root, want = 7.4 + (Math.min(7, p.z + 2) - 7.4) * near, dz = want - r.position.z;
    r.position.z = want;
    r.rotation.y = near > 0.98 && Math.abs(p.x) > 0.4 ? Math.sign(p.x) * 2.2 : dz > 0.001 ? 0 : Math.PI;
    c.host.ch.animate(dt, Math.min(1, Math.abs(dz) / Math.max(dt, 0.001) / 6));
    game.placeLabels(c.host, camera, w, h);
    for (const n of c.others) n.ch.animate(dt, 0, true);
  }

  return {
    board, exit, leave, tick, land,
    // Seconds to the departure you would catch by boarding now.
    wait: () => Math.ceil((departure(Date.now()) - Date.now()) / 1000),
    get now() { return F && { back: F.back, dep: F.dep, ...phaseAt(Date.now(), F.dep) }; },
  };
}
