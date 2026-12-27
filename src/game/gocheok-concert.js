// The concert in Gocheok Sky Dome, as you live it: the light stick on the
// beat, picking your spot, the encore everyone taps for, and the one guest
// called up on stage each show. When things happen is core/gocheok-show.js
// (the clock: nobody runs it), the hall core/gocheok-hall.js, the sound
// core/gocheok-sound.js. All of it is downloaded at the dome's door.
//
// Said to the others in the hall (emotes): gc:s my light stick is up, gc:w a
// wave from me, gc:e<n> n taps for the encore, gc:f it is full, gc:n it
// wasn't, gc:? was it?, gc:o I'm singing along, gc:u I'm going up on stage.
import * as THREE from 'three';
import { getLanguage } from '../core/i18n.js';
import { L, fmt } from '../ui/pocha-ui.js';
import { lendHeld } from '../core/held.js';
import { GocheokSound } from '../core/gocheok-sound.js';
import * as S from '../core/gocheok-show.js';
import { GOCHEOK_TEXT as T } from '../data/gocheok-text.js';
import { lineAt } from '../data/gocheok-lyrics.js';

const COMBO = 8, STICK_S = 6; // taps in a row for a wave; how long a stick stays up after a tap (s)
const RIPPLE = { speed: 20, near: 26, hall: 110 }; // m/s, and how far a tap's and a wave's ring of light goes
const SPOTS = {
  floor: { icon: '🙌', at: [[-6.5, 9.5], [6.5, 9.5], [-7.5, 6], [7.5, 6]], pitch: 0.12 },
  lower: { icon: '💺', a: [1.15, -1.15, 0.8, -0.8], d: 5.3, pitch: 0.2 },
  upper: { icon: '🌃', a: [0.95, -0.95, 0.6, -0.6], d: 25.6, pitch: 0.3 },
};
// The group's talking voices: the browser's own reading voice, bent on purpose
// (Yozi: read out by a machine, it is funnier). [pitch, rate] by member.
const VOICES = [[1.2, 1], [1.7, 1.1], [0.1, 0.95], [0.5, 1.1], [1, 1.2], [1.4, 0.95], [2, 1.25]];
const SPEECH = { zh: 'zh-CN', zht: 'zh-TW', pt: 'pt-BR' };
const RIP_COLORS = ['#ffffff', '#ffe27a', '#ffb347', '#ff7ac0', '#7ae0ff'];

lendHeld('lightstick', (g) => {
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.16, 8), new THREE.MeshLambertMaterial({ color: '#f4f4fa' }));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff1b8' }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  grip.position.y = 0.05; bulb.position.y = halo.position.y = 0.17;
  g.add(grip, bulb, halo);
});

export function createGocheokConcert(game) {
  const now = () => Date.now() / 1000;
  const sound = new GocheokSound((ahead) => S.showAt(now() + ahead, { encore: encoreOn(Math.floor((now() + ahead) / S.CYCLE)) }));
  const enc = new Map(); // hour → { taps, full, seen (we were here for the call), sent }
  const up = new Map(); // character → when its stick goes down (performance.now())
  let room = null, hall = null, st = null, beat = null, wasPart = '', wasOn = true;
  let combo = 0, bestBeat = -1, rip = null, filmed = 0, tapsUnsent = 0, tapT = 0, stickSaid = 0, hinted = false, chip = null, panel = null;
  let sang = 0, guest = null, back = null, asked = -1, ripC = 0, askT = 0;

  const enco = (k) => { if (!enc.has(k)) { enc.set(k, { taps: 0, full: false, seen: false, no: false }); for (const q of enc.keys()) if (q < k - 1) enc.delete(q); } return enc.get(k); };
  // (Came in after the call and nobody has told us: the encore is on.)
  const encoreOn = (k) => { const e = enco(k); return e.full || !(e.no || e.seen); };
  const showNow = () => { const t = now(); return S.showAt(t, { encore: encoreOn(Math.floor(t / S.CYCLE)) }); };
  const beatNow = () => S.beatAt(showNow());
  const people = () => 1 + [...game.others.players.values()].filter((p) => !p.hidden).length;
  const say = (id, key) => game.toast(fmt(L(T[key]), { name: game.others.nameOf(id) || '?' }));
  const mins = (s) => Math.max(1, Math.ceil(s / 60));
  const cheer = (k) => { if (sound.on && !sound.muted) game.sfx.crowd(k); };

  // ---- In and out ----
  async function enter(r) {
    room = r; hall = r.gocheok; wasPart = ''; combo = 0;
    wasOn = game.music.on;
    sound.muted = !wasOn;
    if (game.music.on) await game.music.setOn(false);
    if (room !== r) return;
    game.applyMusicBtn();
    sound.start();
    game.cam.pitch = 0.1; // (low, to see the stage under the upper stand)
    st = showNow();
    if (!st.live) game.toast(fmt(L(T[st.part === 'doors' ? 'soon' : 'next']), { m: mins(st.next) }), 6000);
    else if (st.part === 'end' || (st.part === 'song' && st.from > S.programme(st.k).find((p) => p.part === 'call').from)) askT = 1; // (did they get their encore?)
    chip = document.createElement('button');
    chip.type = 'button'; chip.id = 'gocheok-seats'; chip.className = 'chip';
    chip.textContent = '🎟️ ' + L(T.seats);
    chip.onclick = () => (panel ? closePanel() : openPanel());
    game.hud.append(chip); placeChip();
  }
  // Right under the place's name, wherever that is on this screen.
  function placeChip() { const r = game.hud.querySelector('#store-banner')?.getBoundingClientRect(); if (chip && r?.height) chip.style.top = Math.round(r.bottom + 8) + 'px'; }
  addEventListener('resize', () => setTimeout(placeChip, 100));
  async function leave() {
    if (!room) return;
    closePanel(); chip?.remove(); chip = null; cap?.remove(); cap = null; hush(); said = '';
    for (const ch of up.keys()) down(ch);
    up.clear(); ring(null);
    room = hall = st = beat = guest = back = null; tapsUnsent = 0; asked = -1;
    sound.stop();
    if (wasOn && !game.music.on) { await game.music.setOn(true); game.applyMusicBtn(); }
  }

  // ---- Where to stand ----
  function goTo(kind) {
    const spot = SPOTS[kind], n = Math.floor(Math.random() * 4);
    let x, z;
    if (spot.at) [x, z] = spot.at[n];
    else { const a = spot.a[n]; x = (S.HALF.a + spot.d) * Math.sin(a); z = (S.HALF.b + spot.d) * Math.cos(a); }
    x += (Math.random() - 0.5) * 1.6;
    const ry = Math.atan2(-x, (kind === 'floor' ? S.B_STAGE.z - 4 : -14) - z);
    game.moveTo(room.scene, x, z, ry, ry + Math.PI);
    game.cam.pitch = spot.pitch;
  }
  function openPanel() {
    panel = document.createElement('div');
    panel.id = 'gocheok-panel'; panel.className = 'sheet';
    const h = document.createElement('strong'); h.className = 'wallet-title'; h.textContent = '🎟️ ' + L(T.seats);
    const x = document.createElement('button'); x.type = 'button'; x.className = 'sheet-x'; x.textContent = '✕'; x.onclick = closePanel;
    panel.append(x, h);
    for (const kind of ['floor', 'lower', 'upper']) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chip'; b.dataset.spot = kind; b.textContent = `${SPOTS[kind].icon} ${L(T[kind])}`;
      b.onclick = () => { closePanel(); if (!back) goTo(kind); };
      panel.append(b);
    }
    game.hud.append(panel);
  }
  function closePanel() { panel?.remove(); panel = null; }

  // ---- The light stick ----
  // An arm up with the stick, swaying on the beat, until STICK_S after the last tap.
  function raise(ch) {
    if (!ch) return;
    const fresh = !up.has(ch);
    up.set(ch, performance.now() + STICK_S * 1000);
    if (!fresh) return;
    ch.setHeld('lightstick');
    ch.setMoves(() => { const p = beat ? beat.beat + beat.phase : now() * 2, s = Math.sin(p * Math.PI / 2) * 0.28; return { armR: [-2.65, 0.25 + s, 0], foreR: [-0.15, 0, 0], spine: [0, 0, s * 0.18], bob: 0.03 * Math.abs(Math.sin(p * Math.PI)) }; });
  }
  function down(ch) { ch.setMoves(null); if (ch === game.me) game.holdOwn(); else ch.setHeld(null); }
  function ripple(from, far, color) {
    if (!from || (rip && rip.far > far && rip.r < rip.far * 0.7)) return; // (a big wave isn't cut short by a tap)
    rip = { x: from.x, z: from.z, r: 0, far };
    hall.u.uRipC.value.set(color);
  }
  function tap() {
    if (!st) return;
    raise(game.me);
    const t = performance.now();
    if (t - stickSaid > STICK_S * 700) { stickSaid = t; game.send('gc:s'); }
    if (st.part === 'call') {
      const e = enco(st.k);
      if (t - tapT < 110 || e.full) return;
      tapT = t; e.taps++; tapsUnsent++;
      ripple(game.me.root.position, RIPPLE.near, RIP_COLORS[1]);
      if (e.taps >= S.encoreNeed(people())) filled(st.k, true);
      return;
    }
    const b = beatNow(); // (the moment of the tap, not of the last frame)
    if (!b || b.beat < 0) return;
    const song = S.SONGS[st.song], on = S.offBeat(b, song) < S.ON_BEAT, n = b.phase > 0.5 ? b.beat + 1 : b.beat;
    if (!on || n === bestBeat) { combo = on ? combo : 0; game.clearAction(); return; }
    if (b.sing && t - sang > 4000) { sang = t; game.bubble('오오오! 🎶'); game.send('gc:o'); } // (the crowd sings along)
    combo = n - bestBeat <= 4 ? combo + 1 : 1; // (every beat, every other or once a bar: all count)
    bestBeat = n;
    if (combo >= COMBO) { combo = 0; game.send('gc:w'); wave(game.me.root.position); game.toast(L(T.myWave)); }
    else ripple(game.me.root.position, RIPPLE.near, RIP_COLORS[ripC = (ripC + 1) % RIP_COLORS.length]);
    game.clearAction();
  }
  function wave(from) { rip = null; ripple(from, RIPPLE.hall, '#ffe9a0'); cheer(0.9); }
  // The ring round the action button, closing on the beat.
  function ring(p) {
    const b = game.button;
    if (p == null) { if (b.dataset.beat) { delete b.dataset.beat; b.style.boxShadow = ''; } return; }
    b.dataset.beat = '1';
    const near = p > 0.86 || p < 0.12;
    b.style.boxShadow = `0 0 0 ${near ? 4 : 2}px ${near ? '#ffe27a' : 'rgba(255,255,255,.0)'}, 0 0 0 ${(4 + (1 - p) * 26).toFixed(1)}px rgba(255,122,192,${(0.12 + 0.38 * p).toFixed(2)})`;
  }

  // ---- The encore ----
  function filled(k, mine) {
    const e = enco(k);
    if (e.full) return;
    e.full = true;
    if (mine) game.send('gc:f');
    game.toast(L(T.full)); cheer(1);
  }

  // ---- The guest ----
  // Whose turn it is to be asked, for GUEST_ASK seconds each, until one says yes.
  function myTurn() {
    if (st?.part !== 'guest' || guest || back) return false;
    const n = Math.floor((st.pt - 3) / S.GUEST_ASK);
    if (n < 0 || n > 2 || st.len - st.pt < S.GUEST_BACK + 3) return false;
    const ids = [String(game.myId), ...[...game.others.players.keys()].map(String)];
    return S.guestOrder(st.k, ids)[n % ids.length] === String(game.myId);
  }
  function goUp() {
    if (!myTurn()) return;
    const p = game.me.root.position;
    guest = String(game.myId); back = { x: p.x, z: p.z, ry: game.me.root.rotation.y };
    closePanel();
    game.moveTo(room.scene, S.GUEST_AT.x, S.GUEST_AT.z, 0, Math.PI);
    game.cam.pitch = 0.14;
    game.send('gc:u'); game.toast(L(T.photo), 6000); cheer(1);
    game.clearAction();
  }
  function goBack() {
    if (!back) return;
    const { x, z, ry } = back; back = null;
    if (Math.hypot(game.me.root.position.x, game.me.root.position.z - S.B_STAGE.z) < S.B_STAGE.r + 1) game.moveTo(room.scene, x, z, ry, ry + Math.PI); // (still up there)
  }

  // ---- What the group says ----
  let said = '', spoke = false;
  const hush = () => { if (spoke) { spoke = false; globalThis.speechSynthesis?.cancel(); } };
  const nameOf = (who) => { const n = S.GROUP.members[who] || S.GROUP; return getLanguage() === 'ko' ? n.ko : n.en; };
  function talk() {
    const w = S.wordsAt(st), key = w ? st.k + st.part + st.then + w.n : '';
    if (key === said) return;
    said = key;
    if (!w) return;
    if (w.who < 0 || !w.n) cheer(0.7);
    if (st.pt - w.from < 1.5 && !sound.muted) speak(L(T[w.key]), w.who < 0 ? [2, 6, 3] : [w.who]); // (walked in halfway: read it)
  }
  function speak(text, voices) {
    const say = globalThis.speechSynthesis;
    if (!say) return;
    try {
      const lang = SPEECH[getLanguage()] || getLanguage(), all = say.getVoices(), voice = all.find((v) => v.lang?.slice(0, 2) === lang.slice(0, 2) && (lang.length < 3 || v.lang.replace('_', '-') === lang)) || all.find((v) => v.lang?.slice(0, 2) === lang.slice(0, 2));
      if (all.length && !voice) return; // (no voice for this language: the caption alone)
      hush(); spoke = true;
      for (const i of voices) { const u = new SpeechSynthesisUtterance(text); u.lang = lang; if (voice) u.voice = voice; [u.pitch, u.rate] = VOICES[i]; say.speak(u); }
    } catch { /* no speech in this browser */ }
  }

  // ---- The lyrics ----
  // The line being sung, under the stage (only for a song whose lines are timed, data/gocheok-lyrics.js), or said between the songs.
  let cap = null;
  function caption() {
    const w = S.wordsAt(st), line = w ? `${nameOf(w.who)}: ${L(T[w.key])}` : st.part === 'song' && lineAt(S.SONGS[st.song].id, st.pt);
    if (!line) { cap?.remove(); cap = null; return; }
    if (!cap) { cap = document.createElement('p'); cap.id = 'gocheok-line'; game.hud.append(cap); }
    if (cap.textContent !== line) cap.textContent = line;
  }

  // ---- Every frame ----
  function onPart(was) {
    const { part, k } = st;
    combo = 0; bestBeat = -9;
    if (part === 'open') { cheer(1); guest = null; asked = -1; }
    if (part === 'song') hush();
    if (part === 'song' && was && !S.SONGS[st.song].dark) cheer(0.8);
    if (part === 'song' && !hinted) { hinted = true; game.toast(L(T.hint), 9000); }
    if (part === 'guest') guest = null;
    if (part === 'call') { enco(k).seen = true; game.toast(L(T.call), 6000); }
    if (part === 'end') cheer(1);
    game.clearAction();
  }
  const singer = () => S.wordsAt(st)?.who ?? (beat ? Math.floor(Math.max(0, beat.beat) / 32) * 3 % S.MEMBERS : 3); // (whom the camera is on; -1: all of them)
  function screen() {
    const { part, song, next, pt } = st, s = S.SONGS[song];
    if (part === 'song' && beat?.dark) { hall.draw('black'); return; }
    if (part === 'song' && beat?.sing) { hall.draw('title', '오오오!', '다 같이 · SING ALONG', s.a, s.b); return; }
    const who = singer(), m = S.GROUP.members[who];
    if (S.wordsAt(st)) { hall.draw('title', (m || S.GROUP).ko, (m || S.GROUP).en, '#4f6dff', '#ff7ac0'); return; }
    if (part === 'song' && pt > 9 && beat && beat.beat % 32 < 10 && beat.name !== 'chorus') { hall.draw('title', m.ko, m.en, s.a, s.b); return; } // (who is on the side screens)
    if (part === 'song') { hall.draw(pt < 7 ? 'title' : 'logo', s.name.ko, s.name.en, s.a, s.b); return; }
    if (part === 'call') { const e = enco(st.k), n = e.full ? 1 : Math.min(1, e.taps / S.encoreNeed(people())); hall.draw('call', 'ENCORE!', '앙코르!', '#7a3bd0', '#ff9a4d', Math.round(n * 40) / 40); return; }
    if (part === 'guest' && guest) { hall.draw('title', guest === String(game.myId) ? game.myName() : game.others.nameOf(guest) || '♥', '모레이즈 ♥ MOREIZ', '#4f6dff', '#ff7ac0'); return; }
    if (part === 'doors') { const n = Math.ceil(next); hall.draw('time', `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, '곧 시작해요 · SHOW STARTS SOON'); return; }
    if (part === 'idle' || part === 'practice' || part === 'leave') { hall.draw('title', part === 'leave' ? 'THANK YOU' : 'REHEARSAL', `다음 공연 NEXT SHOW · ${mins(next)} min`, '#3a4a8a', '#6a8ac0'); return; }
    hall.draw('logo');
  }
  let house = 0, beam = 0, wasDark = false, hit = 0;
  function tick(dt) {
    if (!room) return;
    if (game.interior?.gocheok !== hall) { leave(); return; }
    const t = now();
    st = showNow();
    beat = S.beatAt(st);
    if (st.part + st.song !== wasPart) { const was = wasPart; wasPart = st.part + st.song; onPart(was); }
    const { u } = hall, me = game.me.root.position, live = st.live, s = st.song >= 0 ? S.SONGS[st.song] : null, k = Math.min(1, dt * 2.5);

    // The lights: the hall's own while they rehearse, dark for the call.
    const wantHouse = live || st.part === 'doors' ? (st.part === 'doors' ? 0.35 : 0) : 0.75, wantBeam = !live ? (st.part === 'practice' ? 0.35 : 0.1) : st.part === 'call' ? 0.06 : st.part === 'open' ? 0.04 : beat ? 0.55 + 0.45 * beat.energy : 0.7;
    house += (wantHouse - house) * k; beam += (wantBeam - beam) * k;
    // Lights out in the song, then everything on at once with the hit.
    const dark = !!beat?.dark;
    if (dark) { beam = 0; u.uOn.value = 0; } else if (wasDark) { beam = 1; u.uOn.value = 1; hit = 1; cheer(1); }
    wasDark = dark; hit = Math.max(0, hit - dt * 1.6);
    hall.light(house, beam, s?.a || '#ff7ac0');
    if (s && live) { u.uA.value.lerp(_c.set(s.a), k); u.uB.value.lerp(_c.set(s.b), k); }
    u.uFill.value = S.crowdAt(st);
    u.uOn.value += ((dark ? 0 : live ? 1 : st.part === 'doors' ? 0.5 : 0) - u.uOn.value) * k;
    u.uBeat.value = beat ? Math.max(0, beat.beat + beat.phase) : t % 3600 * 1.2;
    u.uHop.value += ((live && beat ? beat.energy : live ? 0.25 : 0) - u.uHop.value) * k;
    u.uFlash.value = Math.max(hit, live && beat?.name === 'chorus' ? 0.27 - beat.phase * 0.9 : 0);
    u.uWords.value += ((st.part === 'guest' && guest ? 1 : 0) - u.uWords.value) * Math.min(1, dt * 3);
    hall.conf.visible = live && (beat?.name === 'chorus' && st.pt > st.len * 0.6 || st.part === 'end' && encoreOn(st.k));
    u.uMe.value.copy(me);
    let n = 0;
    for (const p of game.others.players.values()) if (!p.hidden && n < 6) { const q = p.ch.root.position; if (Math.hypot(q.x - me.x, q.z - me.z) < 30) u.uOthers.value[n++].set(q.x, q.z); }
    while (n < 6) u.uOthers.value[n++].set(999, 999);
    if (rip) { rip.r += dt * RIPPLE.speed * (rip.far > 50 ? 2 : 1); u.uRip.value.set(rip.x, rip.z, rip.r, Math.max(0, 1 - rip.r / rip.far)); if (rip.r > rip.far) rip = null; }

    // In the stands the camera stays above the rows behind you.
    const yaw = game.cam.yaw, far = 5, cx = me.x + Math.sin(yaw) * far, cz = me.z + Math.cos(yaw) * far;
    const rise = (me.y < 3 && S.outBy(cx, cz) > S.CONC.d1 ? 0 : S.groundAt(cx, cz)) - me.y;
    if (rise > 0.4 && S.groundAt(me.x, me.z) !== S.FLOOR_Y) game.cam.pitch = Math.max(game.cam.pitch, Math.atan2(rise - 0.6, far) + 0.05);

    hall.show(S.groupAt(st), dt);
    screen(); caption(); talk();
    // The side screens: whoever has the part, a dozen times a second.
    if ((filmed -= dt) <= 0 && hall.members[0].root.visible) { filmed = 1 / 12; hall.film(game.renderer, Math.max(0, singer())); }

    for (const [ch, until] of up) if (performance.now() > until) { up.delete(ch); down(ch); }
    if (tapsUnsent && (askSend -= dt) <= 0) { askSend = 0.8; game.send('gc:e' + tapsUnsent); tapsUnsent = 0; }
    if (askT && (askT -= dt) <= 0) { askT = 0; game.send('gc:?'); }
    if (st.part === 'guest') {
      if (st.len - st.pt < S.GUEST_BACK) goBack();
      if (myTurn() && asked !== st.k) { asked = st.k; game.toast(L(T.asked), 6000); game.clearAction(); }
    } else goBack();
    ring(tapping() && game.onButton() ? (beat && beat.beat >= 0 ? beat.phase : st.part === 'call' ? (st.pt * 2) % 1 : null) : null);
  }
  const _c = new THREE.Color();
  let askSend = 0;
  const tapping = () => !!st && (st.part === 'song' || st.part === 'practice' || (st.part === 'call' && !enco(st.k).full)) && !!room;

  // The action button while the show is on; null: whatever else is near.
  function action() {
    if (!room || !st) return null;
    if (myTurn()) return { key: 'gc-up', label: '🎤 ' + L(T.up), run: goUp };
    if (st.part === 'call' && !enco(st.k).full) return { key: 'gc-call', label: '📣 ' + L(T.callBtn), run: tap };
    if (tapping()) return { key: 'gc-stick:' + combo, label: `✨ ${L(T.stick)}${combo > 1 ? ' ×' + combo : ''}`, run: tap };
    return null;
  }

  function onMsg(id, e) {
    if (!room) return;
    const m = e.slice(3), blocked = game.blocked(id), k = Math.floor(now() / S.CYCLE), en = enco(k);
    if (m === 's') { if (!blocked) raise(game.others.charOf(id)); return; }
    if (m === 'o') { if (!blocked) { raise(game.others.charOf(id)); game.others.emote(id, null, '오오오! 🎶'); } return; }
    if (m === 'w') { if (!blocked) { raise(game.others.charOf(id)); wave(game.others.rootOf(id)?.position); say(id, 'wave'); } return; }
    if (m === 'f') { if (st?.part === 'call') filled(k, false); else { en.full = true; en.no = false; } return; }
    if (m === 'n') { if (!en.seen) en.no = true; return; }
    if (m === '?') { if (en.seen) game.send(en.full ? 'gc:f' : 'gc:n'); return; }
    if (m === 'u') {
      if (st?.part !== 'guest' || (guest && guest <= String(id))) return;
      if (guest === String(game.myId)) goBack(); // (two said yes at once: one goes up)
      guest = String(id); if (!blocked) say(id, 'guest'); cheer(1); game.clearAction();
      return;
    }
    const taps = /^e(\d+)$/.exec(m);
    if (taps && st?.part === 'call') { en.taps += Math.min(8, +taps[1]); if (en.taps >= S.encoreNeed(people())) filled(k, true); }
  }

  return {
    enter, leave, tick, action, onMsg, busy: () => !!action(),
    here: () => !!room, soundOn: () => !sound.muted, setSound: (on) => { wasOn = on; if (!on) hush(); sound.setMuted(!on); },
    // (for tests)
    state: () => ({ part: st?.part, song: st?.song, beat: st && beatNow(), combo, guest, up: up.size, taps: st ? enco(st.k).taps : 0, full: st ? enco(st.k).full : false, words: hall?.u.uWords.value, here: !!room, sound: sound.where() }),
    tap,
  };
}
