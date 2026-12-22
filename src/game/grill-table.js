// Samgyeopsal grilled at the table itself (Yozi 2026-12-06: "not in a
// window, at the table, so everyone can see", "you have to be able to grill
// it by eye", two whole strips to start, cut with scissors, tongs and
// scissors by the grill). Sit at one of Dwaejimaru's tables and tap 🥓: two
// whole strips of pork belly go on your half of the table's grill and the
// camera comes down over the table. No bars or numbers while you grill:
//   - each piece is two layers coloured by their own side: the top shows
//     the side facing up, the edge the side on the grill,
//   - seven stages you can tell apart (core/grill-game.js): pink raw, pink
//     fading, pale pink, cooked through (no pink, faint grill marks: edible
//     from here), golden, deep golden, burnt black with grey smoke,
//   - white smoke rises while the underside is cooking.
// Tap meat: the tongs turn it over (a whole strip, or a piece once cut).
// Press and hold a strip: the tongs hold it; then swipe across it and the
// scissors cut it at the nearest cut line (from stage 4). Drag a piece cut
// free onto the dish to serve it. Two at a table share the grill, each with
// their own two strips (Yozi's pick) and medal.
//
// Others in the room see your meat cook, flip and come apart, and your tongs
// and scissors move, from the player state's "gr" (core/grill-game.js
// grillSync). The medals and coins are as before.
//
// Downloaded the first time you sit at a grill table, or someone in the room
// is grilling (main.js).
//
// game: { interior, seated, me, others, camera, canvas, wallet, sfx, t,
//   say(line), toast(text), openMenu(), menuLabel(), onMedal(medal, coins), resend() } (getters)
import * as THREE from 'three';
import { xpPlay } from '../core/xp-play.js';
import { getLanguage, localName } from '../core/i18n.js';
import { Grill, Medals, medalFor, medalIcon, grillSync, parseGrillSync, stageOf, BURNT, STRIPS, PIECES, SLICES } from '../core/grill-game.js';

const GAME = 'grill';
const TOP = 0.69; // the grill plate's top (core/interior.js)
const WIDE = 0.075, HALF = 0.01, SEG = 0.085; // a piece: across the strip, each of its two layers, along the strip
const STRIP_X = [0.08, 0.175]; // the strips' middles, this far from the grill's centre towards you
const GAP = 0.016; // between pieces once cut
const DISH = [0.33, -0.3]; // the dish you serve to: towards you, and to the side
const TONGS = [0.4, -0.05], SCISSORS = [0.405, 0.12]; // where they rest on the table
const FLIP_S = 0.32; // a flip's turn, seconds
const DRAG_PX = 26; // a press that moves this far is a drag (less: a tap)
const HOLD_MS = 420; // a press held this long grabs the strip with the tongs

// Clerk lines: [Korean, romanization, { en, ja, zh }].
export const GRILL_LINES = {
  start: ['고기 올려 드릴게요!', 'gogi ollyeo deurilgeyo!', { en: "I'll put the meat on the grill!", ja: 'お肉を載せますね！', zh: '我来把肉放上去！' }],
  burnt: ['앗, 탔어요!', 'at, tasseoyo!', { en: 'Oops, it burnt!', ja: 'あっ、焦げました！', zh: '哎呀，烤焦了！' }],
  good: ['잘 구우셨네요! 맛있게 드세요!', 'jal guusyeonneyo! masitge deuseyo!', { en: 'Nicely grilled! Enjoy!', ja: '上手に焼けましたね！召し上がれ！', zh: '烤得真好！请慢用！' }],
  again: ['괜찮아요, 다시 해 봐요!', 'gwaenchanayo, dasi hae bwayo!', { en: "That's OK, let's try again!", ja: '大丈夫、もう一度やってみましょう！', zh: '没关系，再试一次吧！' }],
};

// The seven stages' looks: [lean, fat, grill marks 0..1, charred, mixed].
// 4 to 6 are mixed (Yozi 2026-12-06: one flat colour made 6 look burnt):
// patches of the stage before and the stage's own colour, so the meat
// browns unevenly as it really does and only 7 reads as burnt.
export const STAGE_LOOK = [
  [[232, 132, 134], [250, 234, 230], 0, false, false], // 1 raw
  [[232, 162, 154], [250, 240, 232], 0, false, false], // 2 pink fading
  [[222, 166, 150], [248, 236, 216], 0.1, false, false], // 3 pale pink
  [[214, 180, 146], [246, 230, 194], 0.3, false, true], // 4 cooked through: no pink
  [[200, 136, 76], [240, 200, 120], 0.55, false, true], // 5 golden
  [[176, 106, 52], [228, 168, 86], 0.7, false, true], // 6 deep golden (still golden, not dark)
  [[58, 38, 26], [98, 66, 40], 1, true, false], // 7 burnt
];
// Patches (x, y, r) where a mixed stage keeps the stage before's colour;
// the same on every piece (fixed, so nothing flickers).
const PATCHES = [[4, 5, 4], [14, 3, 3], [25, 7, 4], [9, 15, 3.5], [20, 17, 4], [29, 20, 3], [5, 26, 4], [16, 28, 3.5], [26, 29, 3]];
const css = (rgb, a = 1) => `rgba(${rgb.join(',')},${a})`;

// A face of a piece at a stage: bands of lean and fat along the strip, grill
// marks once it browns. One texture a stage, shared by every piece.
const faces = new Map();
function faceTexture(stage) {
  let tex = faces.get(stage);
  if (tex) return tex;
  const [lean, fat, mark, charred, mixed] = STAGE_LOOK[stage - 1];
  const cv = document.createElement('canvas');
  cv.width = 32; cv.height = 32; // (u: across the strip, v: along it)
  const g = cv.getContext('2d');
  const bands = [[0, 5, fat], [5, 11, lean], [11, 13, fat], [13, 22, lean], [22, 24, fat], [24, 29, lean], [29, 32, fat]];
  for (const [a, b, col] of bands) { g.fillStyle = css(col); g.fillRect(a, 0, b - a, 32); }
  g.fillStyle = css(fat, 0.55);
  for (const [x, y, w, h] of [[7, 6, 2, 5], [16, 18, 3, 4], [26, 10, 2, 4]]) g.fillRect(x, y, w, h);
  if (mixed) {
    // Soft patches of the stage before (lighter), and a few of a little
    // more done, blended in: uneven browning.
    const [pl, pf] = STAGE_LOOK[stage - 2];
    PATCHES.forEach(([x, y, r], n) => {
      const col = n % 3 === 2 ? lean.map((v) => Math.round(v * 0.9)) : x < 5 || x > 28 ? pf : pl;
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, css(col, 0.85));
      grad.addColorStop(1, css(col, 0));
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    });
  }
  if (mark > 0) {
    g.strokeStyle = `rgba(40,20,10,${0.2 + mark * 0.5})`;
    g.lineWidth = 3;
    for (let y = -20; y < 48; y += 12) { g.beginPath(); g.moveTo(0, y); g.lineTo(32, y + 14); g.stroke(); }
  }
  if (charred) {
    g.fillStyle = 'rgba(10,6,4,0.6)';
    for (const [x, y, r] of [[7, 8, 5], [22, 14, 6], [12, 26, 5]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  }
  tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  faces.set(stage, tex);
  return tex;
}

let puffTex = null;
function puffTexture() {
  if (puffTex) return puffTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const g = cv.getContext('2d');
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,0.9)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return (puffTex = new THREE.CanvasTexture(cv));
}

// Places for a seat with seat.grill = [x, z, side] (side: which half is ours).
// The pieces' spread along a strip comes from its cut lines (gaps: the shown
// gap at each, eased open).
export function piecePlace(seat, strip, piece, gaps = []) {
  const [gx, gz, s] = seat.grill;
  const k0 = strip * (PIECES - 1);
  let total = 0;
  for (let p = 0; p < PIECES - 1; p++) total += gaps[k0 + p] || 0;
  let z = -(PIECES * SEG + total) / 2 + SEG / 2;
  for (let p = 0; p < piece; p++) z += SEG + (gaps[k0 + p] || 0);
  return [gx + STRIP_X[strip] * s, gz + z * s];
}
const at = (seat, [a, b]) => [seat.grill[0] + a * seat.grill[2], seat.grill[1] + b * seat.grill[2]];
export const dishPlace = (seat) => at(seat, DISH);
// Where cut line n (strip k, between piece p and p + 1) is.
function cutPlace(seat, n, gaps) {
  const k = Math.floor(n / (PIECES - 1)), p = n % (PIECES - 1);
  const [x1, z1] = piecePlace(seat, k, p, gaps), [, z2] = piecePlace(seat, k, p + 1, gaps);
  return [x1, (z1 + z2) / 2];
}

const CSS = `
#grill-strip { position: fixed; left: 50%; bottom: 10px; transform: translateX(-50%); z-index: 30; width: min(440px, calc(100vw - 16px)); box-sizing: border-box; padding: 10px 12px; border-radius: 18px; background: rgba(255,250,240,.96); box-shadow: 0 4px 18px rgba(0,0,0,.25); font-size: 14px; }
#grill-strip[hidden] { display: none; }
#grill-strip.slim { width: auto; max-width: calc(100vw - 16px); padding: 8px 46px 8px 14px; border-radius: 999px; }
#grill-strip h3 { margin: 0 30px 4px 0; font-size: 15px; }
#grill-strip p { margin: 2px 0 6px; }
#grill-strip.slim p { margin: 0; font-size: 13px; }
#grill-strip .fine { font-size: 12px; opacity: .75; }
#grill-strip .gs-x { position: absolute; top: 50%; right: 6px; transform: translateY(-50%); width: 30px; height: 30px; border: 0; border-radius: 50%; background: rgba(0,0,0,.08); font-size: 14px; }
#grill-strip:not(.slim) .gs-x { top: 6px; transform: none; }
#grill-strip .gs-actions { display: flex; gap: 8px; justify-content: center; }
#grill-strip .gs-actions button { border: 0; border-radius: 12px; padding: 9px 16px; font-weight: 800; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.2); }
#grill-strip .gs-actions button.primary { background: #e8a23a; color: #fff; }
#grill-strip .gs-result { text-align: center; font-size: 18px; font-weight: 800; }
body.grill-on :is(#action-btn, #action-menu) { display: none; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export function createGrillTable(game) {
  const t = game.t;
  const meaning = (tr) => localName(tr, getLanguage());
  const medals = new Medals();
  const layerGeo = new THREE.BoxGeometry(WIDE, HALF, SEG); // (flush: a whole strip until it is cut)
  const dishGeo = new THREE.CylinderGeometry(0.1, 0.085, 0.016, 20);
  const dishMat = new THREE.MeshLambertMaterial({ color: '#fbfaf6' });
  const steel = new THREE.MeshLambertMaterial({ color: '#c9ccd2' });
  const grip = new THREE.MeshLambertMaterial({ color: '#d8432f' });
  const armGeo = new THREE.BoxGeometry(0.008, 0.006, 0.22), tipGeo = new THREE.BoxGeometry(0.016, 0.006, 0.03);
  const bladeGeo = new THREE.BoxGeometry(0.01, 0.004, 0.09), ringGeo = new THREE.TorusGeometry(0.016, 0.005, 6, 12);
  const want = new THREE.Vector3(), look = new THREE.Vector3();

  if (!document.getElementById('grill-strip-css')) {
    const st = el('style');
    st.id = 'grill-strip-css';
    st.textContent = CSS;
    document.head.append(st);
  }
  const strip = el('div');
  strip.id = 'grill-strip';
  strip.hidden = true;
  document.body.append(strip);

  // Tongs: two long steel arms joined at the back. Scissors: two blades on a
  // pin with red ring handles. Both lie along the table's side, by you.
  function makeTongs() {
    const g = new THREE.Group();
    g.userData.arms = [-1, 1].map((side) => {
      const arm = new THREE.Group();
      const bar = new THREE.Mesh(armGeo, steel);
      bar.position.z = 0.11;
      const tip = new THREE.Mesh(tipGeo, steel);
      tip.position.z = 0.205;
      arm.add(bar, tip);
      arm.position.x = side * 0.012;
      arm.userData.side = side;
      g.add(arm);
      return arm;
    });
    return g;
  }
  function makeScissors() {
    const g = new THREE.Group();
    g.userData.blades = [-1, 1].map((side) => {
      const b = new THREE.Group();
      const blade = new THREE.Mesh(bladeGeo, steel);
      blade.position.z = 0.045;
      const ring = new THREE.Mesh(ringGeo, grip);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(side * 0.014, 0, -0.022);
      b.add(blade, ring);
      b.userData.side = side;
      g.add(b);
      return b;
    });
    return g;
  }

  // One set on a grill: the pieces (two layers each), their smoke, a dish,
  // tongs and scissors, for a seat. Drawn the same for us and for others.
  function makeSet(seat) {
    const group = new THREE.Group();
    const dish = new THREE.Mesh(dishGeo, dishMat);
    const [dx, dz] = dishPlace(seat);
    dish.position.set(dx, TOP + 0.008, dz);
    group.add(dish);
    const pieces = [];
    for (let i = 0; i < SLICES; i++) {
      const g = new THREE.Group();
      const layers = [-1, 1].map((y) => {
        const m = new THREE.Mesh(layerGeo, new THREE.MeshLambertMaterial({ map: faceTexture(1) }));
        m.position.y = (y * HALF) / 2;
        m.userData.piece = i;
        g.add(m);
        return m;
      });
      const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, opacity: 0, depthWrite: false }));
      group.add(g, smoke);
      pieces.push({ g, layers, smoke, puff: Math.random(), shown: [0, 0], stage: [1, 1], down: 0, served: false, spin: 0 });
    }
    const tongs = makeTongs(), scissors = makeScissors();
    group.add(tongs, scissors);
    game.interior.scene.add(group);
    const set = { seat, group, pieces, gaps: new Array(STRIPS * (PIECES - 1)).fill(0), seams: [], tongs, scissors, tongsAt: null, scissorsAt: null, tongsFor: 0, scissorsFor: 0, snip: 0 };
    paintTools(set, 1, null); // (start at rest)
    return set;
  }
  function dropSet(set) {
    if (!set) return;
    set.group.removeFromParent();
    for (const p of set.pieces) { for (const l of p.layers) l.material.dispose(); p.smoke.material.dispose(); }
  }

  // Tools: rest on the table unless an action sends them to a spot for a while.
  function sendTongs(set, x, z, secs = 0.45) { set.tongsAt = [x, z]; set.tongsFor = secs; }
  function sendScissors(set, x, z) { set.scissorsAt = [x, z]; set.scissorsFor = 0.6; set.snip = 0.6; }
  function paintTools(set, dt, holding) {
    const seat = set.seat, s = seat.grill[2];
    const ease = 1 - Math.exp(-dt * 14);
    set.tongsFor -= dt;
    set.scissorsFor -= dt;
    // Tongs: on a piece just turned or dragged, on the held strip, or resting.
    let tg = null;
    if (holding != null) tg = piecePlace(seat, holding, 0, set.gaps);
    if (set.tongsFor > 0 && set.tongsAt) tg = set.tongsAt;
    const T = set.tongs;
    if (tg) {
      want.set(tg[0], TOP + 0.03, tg[1] - 0.21 * s); // (the tips on the meat, the arms reaching back to you)
      T.rotation.set(-0.12, s > 0 ? 0 : Math.PI, 0);
    } else {
      const [x, z] = at(seat, TONGS);
      want.set(x, TOP + 0.004, z - 0.11 * s);
      T.rotation.set(0, s > 0 ? 0 : Math.PI, 0);
    }
    T.position.lerp(want, ease);
    const open = tg ? 0.004 : 0.012;
    for (const a of T.userData.arms) a.position.x += (a.userData.side * open - a.position.x) * ease;
    // Scissors: snip at a cut line, or rest.
    const S = set.scissors;
    if (set.scissorsFor > 0 && set.scissorsAt) {
      want.set(set.scissorsAt[0] + 0.07 * s, TOP + 0.03, set.scissorsAt[1]);
      S.rotation.set(0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0.25); // (blades across the strip, from your side)
    } else {
      const [x, z] = at(seat, SCISSORS);
      want.set(x, TOP + 0.004, z);
      S.rotation.set(0, s > 0 ? 0 : Math.PI, 0);
    }
    S.position.lerp(want, ease);
    set.snip = Math.max(0, set.snip - dt);
    const ang = set.snip > 0 ? Math.abs(Math.sin(set.snip * 18)) * 0.35 : 0.05;
    for (const b of S.userData.blades) b.rotation.y = b.userData.side * ang;
  }

  // Match a set's meshes to the grill's state ({ slices, seams }). smooth:
  // ease towards it, for others' coarse numbers (and play their tools);
  // drag: the piece we drag and where; holding: the strip the tongs hold.
  function paintSet(set, state, dt, smooth, drag, holding) {
    const seat = set.seat;
    for (let n = 0; n < set.gaps.length; n++) {
      const cutNow = !!state.seams[n];
      if (cutNow && !set.seams[n] && smooth) { const [x, z] = cutPlace(seat, n, set.gaps); sendScissors(set, x, z); }
      set.seams[n] = cutNow;
      set.gaps[n] += ((cutNow ? GAP : 0) - set.gaps[n]) * Math.min(1, dt * 10);
    }
    let stacked = 0;
    state.slices.forEach((st, i) => {
      const p = set.pieces[i];
      for (const k of [0, 1]) {
        p.shown[k] = smooth ? p.shown[k] + (st.sides[k] - p.shown[k]) * Math.min(1, dt * 3) : st.sides[k];
        const stage = stageOf(p.shown[k]);
        if (p.stage[k] !== stage) { p.stage[k] = stage; p.layers[k].material.map = faceTexture(stage); p.layers[k].material.needsUpdate = true; }
      }
      if (st.down !== p.down && !st.served) {
        p.down = st.down;
        p.spin = FLIP_S;
        if (smooth) { const [x, z] = piecePlace(seat, st.strip, st.piece, set.gaps); sendTongs(set, x, z); }
      }
      p.spin = Math.max(0, p.spin - dt);
      const g = p.g;
      const turned = p.down ? Math.PI : 0;
      if (st.served) {
        const [dx, dz] = dishPlace(seat);
        const a = stacked * 2.4;
        g.position.set(dx + Math.cos(a) * 0.03, TOP + 0.024 + Math.floor(stacked / 3) * 0.016, dz + Math.sin(a) * 0.03);
        g.rotation.set(turned, a, 0);
        stacked++;
      } else if (drag?.i === i) {
        g.position.copy(drag.at);
        g.rotation.set(0, 0, turned + 0.2);
      } else {
        const [x, z] = piecePlace(seat, st.strip, st.piece, set.gaps);
        const lift = holding === st.strip ? 0.012 : 0;
        const u = p.spin / FLIP_S; // 1 → 0 while it turns over
        g.position.set(x, TOP + HALF + lift + Math.sin(u * Math.PI) * 0.07, z);
        g.rotation.set(0, 0, turned - u * Math.PI * (p.down ? 1 : -1)); // (turns over round the strip's length)
      }
      p.served = st.served;
      // Smoke over a piece whose underside is cooking: white puffs, grey once burnt.
      const under = st.served || drag?.i === i ? 0 : p.shown[p.down];
      const heat = under < 0.6 ? 0 : Math.min(1, (under - 0.4) / 3);
      p.puff = (p.puff + dt * (0.6 + heat * 0.5)) % 1;
      const sm = p.smoke;
      sm.visible = heat > 0 && i % 2 === 0; // (a puff for every two pieces is plenty)
      if (sm.visible) {
        sm.position.set(g.position.x + Math.sin(p.puff * 6 + i) * 0.015, TOP + 0.03 + p.puff * 0.28, g.position.z);
        sm.scale.setScalar(0.05 + p.puff * 0.12);
        const burnt = under >= BURNT;
        sm.material.color.setRGB(burnt ? 0.32 : 0.95, burnt ? 0.3 : 0.95, burnt ? 0.29 : 0.95);
        sm.material.opacity = (1 - p.puff) * (burnt ? 0.75 : 0.3 + heat * 0.25);
      }
    });
    paintTools(set, dt, holding);
  }

  // ---- our own round ----
  let round = null; // { seat, grill, set, warned, done }
  let holding = null; // the strip our tongs hold
  let drag = null; // { i, at: Vector3 }
  const seatIndex = (seat) => game.interior?.seats?.indexOf(seat) ?? -1;
  const say = (key) => {
    const [ko, rom, tr] = GRILL_LINES[key];
    game.say([ko, rom, meaning(tr)]);
  };

  function frame(title) {
    strip.classList.remove('slim');
    const x = el('button', 'gs-x', '✕');
    x.setAttribute('aria-label', t('order.close'));
    x.onclick = () => api.stop();
    strip.replaceChildren(x);
    if (title) strip.append(el('h3', null, title));
  }
  function renderIdle() {
    frame('🥓 ' + t('grill.title'));
    strip.append(el('p', 'fine', t('grill.tableHow')));
    const best = medals.best(GAME);
    strip.append(el('p', null, (best ? t('grill.best', { medal: medalIcon(best) + ' ' + t('grill.' + best) }) : t('grill.noMedal')) + ' · 🥇 90+ · 🥈 75+ · 🥉 55+'));
    const go = el('button', 'primary', t('grill.start'));
    go.onclick = () => startRound();
    const menu = el('button', null, game.menuLabel());
    menu.onclick = () => { api.stop(); game.openMenu(); };
    const row = el('div', 'gs-actions');
    row.append(go, menu);
    strip.append(row);
  }
  function startRound() {
    const seat = game.seated;
    if (!seat?.grill) return;
    dropSet(round?.set);
    round = { seat, grill: new Grill(), set: makeSet(seat), warned: new Set() };
    holding = null;
    say('start');
    game.sfx.pop?.();
    frame(null);
    strip.classList.add('slim'); // (only a reminder while you grill: you watch the meat, not a panel)
    strip.append(el('p', null, t('grill.tableTip')));
    game.resend();
  }
  const live = () => !!round && !round.done;
  function flipPiece(i) {
    if (!live()) return;
    const s = round.grill.slices[i];
    if (!s || s.served) return;
    round.grill.flip(i);
    if (holding === s.strip) holding = null;
    const [x, z] = piecePlace(round.seat, s.strip, s.piece, round.set.gaps);
    sendTongs(round.set, x, z);
    game.sfx.pop?.();
    game.resend();
  }
  function hold(k) {
    if (!live() || k == null) return;
    holding = k;
    game.sfx.pop?.();
    game.resend();
  }
  function cutAt(k, p) {
    if (!live()) return false;
    if (holding !== k) { game.toast(t('grill.holdFirst')); return false; }
    const n = round.grill.seamIndex(k, p);
    if (!round.grill.canCut(k, p)) { if (!round.grill.seams[n]) game.toast(t('grill.cutLater')); return false; }
    round.grill.cut(k, p);
    const [x, z] = cutPlace(round.seat, n, round.set.gaps);
    sendScissors(round.set, x, z);
    game.sfx.pop?.();
    if (round.grill.seams.slice(k * (PIECES - 1), (k + 1) * (PIECES - 1)).every(Boolean)) holding = null; // (all cut: the tongs let go)
    game.resend();
    return true;
  }
  // Cut strip k at the uncut line nearest z (world).
  function cutNear(k, z) {
    if (!live()) return false;
    let best = null, bd = Infinity;
    for (let p = 0; p < PIECES - 1; p++) {
      const n = round.grill.seamIndex(k, p);
      if (round.grill.seams[n]) continue;
      const d = Math.abs(cutPlace(round.seat, n, round.set.gaps)[1] - z);
      if (d < bd) { bd = d; best = p; }
    }
    return best != null && cutAt(k, best);
  }
  function servePiece(i) {
    if (!live()) return false;
    if (round.grill.serve(i) == null) { game.toast(t('grill.cutFirst')); return false; }
    game.sfx.pop?.();
    game.resend();
    if (round.grill.done) finish();
    return true;
  }
  function finish() {
    round.done = true;
    holding = null;
    const score = round.grill.score;
    const medal = medalFor(score);
    const coins = medal ? medals.add(GAME, medal) : 0;
    if (coins) game.wallet.add(coins, undefined, { r: 'medal', once: 'medal:' + GAME + ':' + medal });
    say(medal ? 'good' : 'again');
    game.me.play?.(medal ? 'cheer' : 'wave');
    frame('🥓 ' + t('grill.title'));
    const big = el('div', 'gs-result', `${medal ? medalIcon(medal) : '🔥'} ${t('grill.score', { n: score })}`);
    strip.append(big, el('p', null, medal ? t('grill.' + medal) + (coins ? ` · 🪙 +${coins}` : '') : t('grill.tryAgain')));
    const again = el('button', 'primary', t('grill.again'));
    again.onclick = () => startRound();
    const row = el('div', 'gs-actions');
    row.append(again);
    strip.append(row);
    xpPlay('grill');
    game.onMedal(medal, coins);
  }

  // Touch on the grill, ahead of core/input.js's look round, while grilling:
  //   tap meat → flip; press and hold → the tongs hold that strip;
  //   swipe across the held strip → the scissors cut it; drag a piece cut
  //   free → onto the dish; tap anywhere else → the tongs let go.
  {
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TOP + 0.06));
    const toRay = (e) => {
      const r = game.canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), game.camera);
      return ray;
    };
    // The piece under the pointer, and where on it; or null.
    const hitPiece = (e) => {
      toRay(e);
      const meshes = round.set.pieces.filter((p, i) => !round.grill.slices[i].served).flatMap((p) => p.layers);
      const hit = ray.intersectObjects(meshes, false)[0];
      if (hit) return { i: hit.object.userData.piece, point: hit.point };
      let best = 0.035, out = null; // (thin: a near miss next to one still counts)
      round.set.pieces.forEach((p, i) => {
        if (round.grill.slices[i].served) return;
        const d = ray.ray.distanceToPoint(p.g.position);
        if (d < best) { best = d; out = { i, point: p.g.position.clone() }; }
      });
      return out;
    };
    let press = null; // { i, x0, y0, mode: tap | held | drag | swipe | none, crossed }
    let holdTimer = 0;
    const stopIt = (e) => e.stopImmediatePropagation();
    game.canvas.addEventListener('pointerdown', (e) => {
      if (!live()) return;
      const h = hitPiece(e);
      press = { i: h?.i ?? null, x0: e.clientX, y0: e.clientY, mode: h ? 'tap' : 'swipe', crossed: null };
      clearTimeout(holdTimer);
      if (h && holding !== round.grill.slices[h.i].strip && round.grill.group(h.i).length > 1) {
        holdTimer = setTimeout(() => { if (press?.mode === 'tap' && press.i === h.i && live()) { press.mode = 'held'; hold(round.grill.slices[h.i].strip); } }, HOLD_MS);
      }
      stopIt(e);
      try { game.canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    }, true);
    game.canvas.addEventListener('pointermove', (e) => {
      if (!press || !live()) return;
      stopIt(e);
      const far = Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > DRAG_PX;
      if (press.mode === 'tap' && far) {
        clearTimeout(holdTimer);
        const s = round.grill.slices[press.i];
        if (holding === s.strip && round.grill.group(press.i).length > 1) press.mode = 'swipe'; // (on the held strip: the scissors)
        else if (round.grill.group(press.i).length === 1) { press.mode = 'drag'; drag = { i: press.i, at: new THREE.Vector3() }; }
        else { press.mode = 'none'; game.toast(t(holding == null ? 'grill.holdFirst' : 'grill.cutFirst')); }
      }
      if (press.mode === 'drag') {
        toRay(e).ray.intersectPlane(plane, drag.at);
        sendTongs(round.set, drag.at.x, drag.at.z, 0.2);
      } else if (press.mode === 'swipe' && far) {
        const h = hitPiece(e);
        if (h && holding === round.grill.slices[h.i].strip) press.crossed = { k: holding, z: h.point.z };
        else if (h && !press.crossed && holding == null) press.crossed = { k: null };
      }
    }, true);
    const release = (e) => {
      clearTimeout(holdTimer);
      if (!press) return;
      const p = press;
      press = null;
      stopIt(e);
      if (!live()) { drag = null; return; }
      if (p.mode === 'drag') {
        const [dx, dz] = dishPlace(round.seat), [gx, gz] = round.seat.grill;
        const a = drag.at;
        const nearDish = Math.hypot(a.x - dx, a.z - dz) < 0.17;
        const offGrill = Math.hypot(a.x - gx, a.z - gz) > 0.3 && Math.hypot(a.x - dx, a.z - dz) < Math.hypot(a.x - gx, a.z - gz) + 0.1;
        const i = drag.i;
        drag = null;
        if (nearDish || offGrill) servePiece(i);
      } else if (p.mode === 'swipe') {
        if (p.crossed?.k != null) cutNear(p.crossed.k, p.crossed.z);
        else if (p.crossed) game.toast(t('grill.holdFirst')); // (swiped across meat nobody holds)
        else if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < DRAG_PX && holding != null) { holding = null; game.resend(); } // (a tap off the meat: let go)
      } else if (p.mode === 'tap') flipPiece(p.i);
    };
    game.canvas.addEventListener('pointerup', release, true);
    game.canvas.addEventListener('pointercancel', () => { clearTimeout(holdTimer); press = null; drag = null; }, true);
  }

  // ---- others' grills ----
  const peers = new Map(); // player id → { key, set }
  function syncPeers(dt) {
    const seats = game.interior?.seats;
    const seen = new Set();
    if (seats && game.interior?.store?.workshop === 'grill') {
      for (const [id, q] of game.others.players) {
        const g = !q.hidden && parseGrillSync(q.target?.gr);
        const seat = g && seats[g.seatIndex];
        if (!seat?.grill || seat === round?.seat) continue;
        seen.add(id);
        let pe = peers.get(id);
        if (!pe || pe.key !== g.seatIndex) {
          dropSet(pe?.set);
          pe = { key: g.seatIndex, set: makeSet(seat), fresh: true };
          pe.set.seams = [...g.seams]; // (cuts made before we came: no snip)
          peers.set(id, pe);
        }
        paintSet(pe.set, g, dt, !pe.fresh, null, g.hold);
        pe.fresh = false;
      }
    }
    for (const [id, pe] of peers) if (!seen.has(id)) { dropSet(pe.set); peers.delete(id); }
  }

  let camAt = null, hidMe = false;
  const api = {
    get open() { return !strip.hidden; },
    get grilling() { return live(); },
    peerCount: () => peers.size,
    // For tests (main.js __mk): our pieces' state, and the actions by number.
    debug: () => round && { done: !!round.done, score: round.grill.score, holding, seams: [...round.grill.seams], slices: round.grill.slices.map((s, i) => ({ down: s.down, served: s.served, sides: [...s.sides], at: round.set.pieces[i].g.position.toArray() })) },
    flip: (i) => flipPiece(i),
    hold: (k) => hold(k),
    cut: ([k, p]) => cutAt(k, p),
    serve: (i) => servePiece(i),
    cook: (c) => { if (live()) for (const s of round.grill.slices) s.sides[s.down] = Math.max(s.sides[s.down], c); }, // (tests: skip the wait)
    // The seat's button: open the strip at a grill table.
    action() {
      if (!game.seated?.grill || !strip.hidden) return null;
      return { key: 'grill-table', label: '🥓 ' + t('grill.open'), run: () => api.show() };
    },
    show() {
      if (!game.seated?.grill) return;
      strip.hidden = false;
      document.body.classList.add('grill-on');
      camAt = null;
      renderIdle();
    },
    // Up from the table, out of the room, or ✕: the meat comes off.
    stop() {
      strip.hidden = true;
      document.body.classList.remove('grill-on');
      dropSet(round?.set);
      round = null;
      holding = null;
      drag = null;
      game.resend();
    },
    leftRoom() {
      api.stop();
      for (const pe of peers.values()) dropSet(pe.set);
      peers.clear();
    },
    tick(dt) {
      if (round && game.seated !== round.seat) api.stop();
      if (!strip.hidden && !game.seated?.grill) api.stop();
      if (round) {
        if (!round.done) {
          round.grill.step(dt);
          for (const s of round.grill.slices) if (!s.served && s.sides[s.down] >= BURNT && !round.warned.has(s.strip)) { round.warned.add(s.strip); say('burnt'); }
        }
        paintSet(round.set, round.grill, dt, false, drag, holding);
      }
      syncPeers(dt);
    },
    state(st) {
      if (round && game.interior) st.gr = grillSync(seatIndex(round.seat), round.grill, live() ? holding : null);
    },
    // While the strip is up: look down over the table from your seat, so
    // you see the meat up close and whoever sits across.
    camera(dt) {
      if (strip.hidden || !game.seated?.grill) { if (hidMe) { game.me.root.visible = true; hidMe = false; } return; }
      const [gx, gz, s] = game.seated.grill;
      const cam = game.camera;
      const me = game.me.root.position;
      // (just in front of your own head, a little to the side, looking down
      // over the meat to the face across the table)
      want.set(gx + s * 0.58, me.y + 1.45, gz + 0.3 * s);
      if (!camAt) camAt = cam.position.clone();
      camAt.lerp(want, 1 - Math.exp(-dt * 6));
      cam.position.copy(camAt);
      cam.up.set(0, 1, 0);
      cam.lookAt(look.set(gx - s * 0.05, 0.86, gz));
      game.me.root.visible = false; // (our own head would hide the meat: in your eyes, as at the card tables)
      hidMe = true;
    },
  };
  return api;
}
