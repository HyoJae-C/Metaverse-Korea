// Samgyeopsal grilled at the table itself (Yozi 2026-12-06: "not in a
// window, at the table, so everyone can see", and "you have to be able to
// grill it by eye"). Sit at one of Dwaejimaru's tables and tap 🥓: four
// slices of pork belly go on your half of the table's grill and the camera
// comes down over the table. There are no bars or numbers while you grill:
//   - the top of a slice shows the side that is up, its edge shows the side
//     on the grill (each slice is two layers, coloured by their own side),
//   - raw is pink with white fat; cooked through (DONE) it is pale with no
//     pink and faint grill marks; golden has dark marks and golden fat; both
//     score full (Yozi: past done it is taste). Past that it goes dark and
//     the smoke over it turns grey,
//   - the slice shrinks a little as it cooks, and sizzles (white smoke) once
//     the side underneath is cooking.
// Tap a slice to flip it; drag it onto the dish in your corner to serve it.
// Two at a table share the grill, four slices each (Yozi picked that over
// grilling one set together), and both get their own medal.
//
// Others in the room see your meat cook and flip from the player state's
// "gr" (core/grill-game.js grillSync), drawn the same on your half.
// The rules are core/grill-game.js, as before; the medals and coins too.
//
// Downloaded the first time you sit at a grill table, or someone in the room
// is grilling (main.js).
//
// game: { interior, seated, me, others, camera, canvas, wallet, sfx, t,
//   say(line), openMenu(), menuLabel(), onMedal(medal, coins), resend() } (getters)
import * as THREE from 'three';
import { getLanguage, localName } from '../core/i18n.js';
import { Grill, Medals, medalFor, medalIcon, grillSync, parseGrillSync, DONE, GOLDEN, BURNT, SLICES } from '../core/grill-game.js';

const GAME = 'grill';
const TOP = 0.69; // the grill plate's top (core/interior.js)
const LONG = 0.16, HALF = 0.0075, WIDE = 0.068; // a slice: from you across the grill, each of its two layers, side to side
const ROW = 0.085; // slices side by side, this far apart
const OUT = 0.14; // their middle, this far from the grill's centre towards you
const DISH = [0.33, -0.3]; // the dish you serve to: towards you, and to the side
const FLIP_S = 0.32; // a flip's turn, seconds
const DRAG_PX = 28; // a press that moves this far picks the slice up (less: a tap, a flip)

// Clerk lines: [Korean, romanization, { en, ja, zh }].
export const GRILL_LINES = {
  start: ['고기 올려 드릴게요!', 'gogi ollyeo deurilgeyo!', { en: "I'll put the meat on the grill!", ja: 'お肉を載せますね！', zh: '我来把肉放上去！' }],
  burnt: ['앗, 탔어요!', 'at, tasseoyo!', { en: 'Oops, it burnt!', ja: 'あっ、焦げました！', zh: '哎呀，烤焦了！' }],
  good: ['잘 구우셨네요! 맛있게 드세요!', 'jal guusyeonneyo! masitge deuseyo!', { en: 'Nicely grilled! Enjoy!', ja: '上手に焼けましたね！召し上がれ！', zh: '烤得真好！请慢用！' }],
  again: ['괜찮아요, 다시 해 봐요!', 'gwaenchanayo, dasi hae bwayo!', { en: "That's OK, let's try again!", ja: '大丈夫、もう一度やってみましょう！', zh: '没关系，再试一次吧！' }],
};

// Colours by doneness: lean meat raw pink → golden brown → charred, and the
// fat raw white → golden → dark.
const mix = (stops, c) => {
  for (let i = 1; i < stops.length; i++) {
    const [c1, a] = stops[i - 1], [c2, b] = stops[i];
    if (c <= c2 || i === stops.length - 1) {
      const u = Math.max(0, Math.min(1, (c - c1) / (c2 - c1)));
      return a.map((v, k) => Math.round(v + (b[k] - v) * u));
    }
  }
  return stops[stops.length - 1][1];
};
// Raw stays pink until it turns pale and opaque just before DONE (cooked
// through: no pink left), then browns to golden; past that, dark fast.
const LEAN = [[0, [232, 136, 136]], [0.35, [226, 150, 140]], [DONE, [214, 172, 136]], [GOLDEN, [182, 112, 58]], [0.98, [138, 80, 40]], [BURNT, [92, 52, 30]], [1.4, [34, 24, 20]]];
const FAT = [[0, [250, 236, 230]], [0.35, [250, 240, 228]], [DONE, [246, 226, 184]], [GOLDEN, [234, 184, 100]], [0.98, [190, 128, 60]], [BURNT, [130, 82, 42]], [1.4, [48, 34, 26]]];
export const leanRgb = (c) => mix(LEAN, c);
export const fatRgb = (c) => mix(FAT, c);
const css = (rgb, a = 1) => `rgba(${rgb.join(',')},${a})`;

// The face of a slice at doneness c (a side of pork belly: bands of lean and
// fat along it; grill marks once it browns). Drawn once per step of 0.05
// and shared by every slice in the room.
const STEP = 0.05;
const faces = new Map();
export const faceStep = (c) => Math.max(0, Math.min(28, Math.round(c / STEP)));
function faceTexture(c) {
  const k = faceStep(c);
  let tex = faces.get(k);
  if (tex) return tex;
  c = k * STEP;
  const cv = document.createElement('canvas');
  cv.width = 32; cv.height = 64; // (u: across the slice, v: along it)
  const g = cv.getContext('2d');
  const lean = leanRgb(c), fat = fatRgb(c);
  // Pork belly: lean and fat in bands along the slice, a thick fat edge on one side.
  const bands = [[0, 5, fat], [5, 11, lean], [11, 13, fat], [13, 22, lean], [22, 24, fat], [24, 29, lean], [29, 32, fat]];
  for (const [a, b, col] of bands) { g.fillStyle = css(col); g.fillRect(a, 0, b - a, 64); }
  // A little marbling, the same on every slice.
  g.fillStyle = css(fat, 0.55);
  for (const [x, y, w, h] of [[7, 10, 2, 6], [16, 30, 3, 5], [19, 48, 2, 7], [26, 18, 2, 4], [8, 40, 3, 4]]) g.fillRect(x, y, w, h);
  // Grill marks: diagonal stripes that darken as the side cooks.
  const mark = Math.max(0, Math.min(1, (c - 0.45) / 0.4)); // (faint at DONE, clear at golden)
  if (mark > 0) {
    g.strokeStyle = `rgba(40,20,10,${0.25 + mark * 0.45})`;
    g.lineWidth = 3;
    for (let y = -24; y < 80; y += 14) { g.beginPath(); g.moveTo(0, y); g.lineTo(32, y + 16); g.stroke(); }
  }
  // Charred patches once it burns.
  if (c >= BURNT) {
    g.fillStyle = 'rgba(12,8,6,0.55)';
    for (const [x, y, r] of [[6, 12, 5], [22, 26, 6], [12, 50, 6], [26, 56, 4]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  }
  tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  faces.set(k, tex);
  return tex;
}

// A soft puff for the smoke.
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

// Where slice i (or the dish) sits for a seat with seat.grill = [x, z, side].
export function slicePlace(seat, i) {
  const [gx, gz, s] = seat.grill;
  return [gx + OUT * s, gz + (i - (SLICES - 1) / 2) * ROW * s];
}
export function dishPlace(seat) {
  const [gx, gz, s] = seat.grill;
  return [gx + DISH[0] * s, gz + DISH[1] * s];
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
  const layerGeo = new THREE.BoxGeometry(LONG, HALF, WIDE);
  const dishGeo = new THREE.CylinderGeometry(0.1, 0.085, 0.016, 20);
  const dishMat = new THREE.MeshLambertMaterial({ color: '#fbfaf6' });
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

  // One set of meat on a grill: four slices (two layers each), their smoke
  // and a dish, for a seat. Drawn the same for us and for others.
  function makeSet(seat) {
    const group = new THREE.Group();
    const dish = new THREE.Mesh(dishGeo, dishMat);
    const [dx, dz] = dishPlace(seat);
    dish.position.set(dx, TOP + 0.008, dz);
    group.add(dish);
    const slices = [];
    for (let i = 0; i < SLICES; i++) {
      const slice = new THREE.Group();
      slice.userData.slice = i;
      const layer = (y) => {
        const m = new THREE.Mesh(layerGeo, new THREE.MeshLambertMaterial({ map: faceTexture(0) }));
        m.position.y = y;
        m.userData.slice = i;
        slice.add(m);
        return m;
      };
      const a = layer(-HALF / 2), b = layer(HALF / 2); // (side A starts down)
      const smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTexture(), transparent: true, opacity: 0, depthWrite: false }));
      group.add(slice, smoke);
      slices.push({ slice, layers: [a, b], smoke, puff: Math.random(), shown: [0, 0], down: 0, served: false, spin: 0 });
    }
    game.interior.scene.add(group);
    return { seat, group, slices };
  }
  function dropSet(set) {
    if (!set) return;
    set.group.removeFromParent();
    for (const s of set.slices) { for (const l of s.layers) l.material.dispose(); s.smoke.material.dispose(); }
  }
  // Match a set's meshes to the slices' state (sides: how cooked each side
  // is; smooth: ease towards it, for others' coarse numbers). held: the
  // slice we are dragging, and where it is.
  function paintSet(set, state, dt, smooth, held) {
    const seat = set.seat;
    let stacked = 0;
    state.forEach((st, i) => {
      const s = set.slices[i];
      for (const k of [0, 1]) s.shown[k] = smooth ? s.shown[k] + (st.sides[k] - s.shown[k]) * Math.min(1, dt * 3) : st.sides[k];
      if (st.down !== s.down && !st.served) { s.down = st.down; s.spin = FLIP_S; }
      s.spin = Math.max(0, s.spin - dt);
      // Layer k is side k: side A is the bottom layer of the slice as it was
      // laid down; a flip turns the whole slice over.
      for (const k of [0, 1]) {
        const tex = faceTexture(s.shown[k]);
        if (s.layers[k].material.map !== tex) { s.layers[k].material.map = tex; s.layers[k].material.needsUpdate = true; }
      }
      const cooked = Math.min(1, (s.shown[0] + s.shown[1]) / (2 * GOLDEN));
      const g = s.slice;
      g.scale.set(1 - 0.16 * cooked, 1 + 0.25 * cooked, 1 - 0.08 * cooked); // (shrinks and puffs up a little)
      const turned = s.down ? Math.PI : 0;
      if (st.served) {
        const [dx, dz] = dishPlace(seat);
        g.position.set(dx + (stacked % 2 ? 0.01 : -0.01), TOP + 0.03 + stacked * 0.017, dz);
        g.rotation.set(turned, stacked * 0.6, 0);
        stacked++;
      } else if (held?.i === i) {
        g.position.copy(held.at);
        g.rotation.set(turned, 0, 0.15);
      } else {
        const [x, z] = slicePlace(seat, i);
        const u = s.spin / FLIP_S; // 1 → 0 while it turns over
        g.position.set(x, TOP + HALF + Math.sin(u * Math.PI) * 0.07, z);
        g.rotation.set(turned - u * Math.PI * (s.down ? 1 : -1), 0, 0); // (turns over sideways, round its long side)
      }
      s.served = st.served;
      // Smoke over a slice whose underside is cooking: white puffs, grey once burnt.
      const under = st.served || held?.i === i ? 0 : s.shown[s.down];
      const heat = under < 0.25 ? 0 : Math.min(1, (under - 0.15) / 0.6);
      s.puff = (s.puff + dt * (0.7 + heat * 0.5)) % 1;
      const sm = s.smoke;
      sm.visible = heat > 0;
      if (sm.visible) {
        const [x, z] = slicePlace(seat, i);
        sm.position.set(x + Math.sin(s.puff * 6 + i) * 0.015, TOP + 0.03 + s.puff * 0.28, z);
        sm.scale.setScalar(0.05 + s.puff * 0.12);
        const burnt = under >= BURNT;
        sm.material.color.setRGB(burnt ? 0.32 : 0.95, burnt ? 0.3 : 0.95, burnt ? 0.29 : 0.95);
        sm.material.opacity = (1 - s.puff) * (burnt ? 0.75 : 0.35 + heat * 0.25);
      }
    });
  }

  // ---- our own round ----
  let round = null; // { seat, grill, set, warned, done }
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
    say('start');
    game.sfx.pop?.();
    frame(null);
    strip.classList.add('slim'); // (only a reminder while you grill: you watch the meat, not a panel)
    strip.append(el('p', null, t('grill.tableTip')));
    game.resend();
  }
  function flipSlice(i) {
    if (!round || round.done) return;
    const s = round.grill.slices[i];
    if (!s || s.served) return;
    round.grill.flip(i);
    game.sfx.pop?.();
    game.resend();
  }
  function serveSlice(i) {
    if (!round || round.done) return;
    round.grill.serve(i);
    game.sfx.pop?.();
    game.resend();
    if (round.grill.done) finish();
  }
  function finish() {
    round.done = true;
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
    game.onMedal(medal, coins);
  }

  // Tap a slice of ours: flip it. Press and drag it: it comes off the grill
  // with the tongs and follows; let go over the dish (or anywhere off the
  // grill towards it) and it is served, elsewhere it goes back.
  let held = null; // { i, at: Vector3, x0, y0 }
  {
    const ray = new THREE.Raycaster();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TOP + 0.06));
    const toRay = (e) => {
      const r = game.canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), game.camera);
      return ray;
    };
    const pick = (e) => {
      if (!round || round.done) return null;
      toRay(e);
      const live = round.set.slices.filter((s, i) => !round.grill.slices[i].served);
      const hit = ray.intersectObjects(live.flatMap((s) => s.layers), false)[0]?.object;
      if (hit) return hit.userData.slice;
      let best = 0.05, at = null; // (a slice is thin: a near miss next to one still counts)
      for (const s of live) {
        const d = ray.ray.distanceToPoint(s.slice.position);
        if (d < best) { best = d; at = s.slice.userData.slice; }
      }
      return at;
    };
    let press = null;
    game.canvas.addEventListener('pointerdown', (e) => {
      const i = pick(e);
      press = i == null ? null : { i, x0: e.clientX, y0: e.clientY, t: performance.now() };
      if (!press) return;
      e.stopImmediatePropagation(); // (not a look round: core/input.js listens after us)
      try { game.canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    }, true);
    game.canvas.addEventListener('pointermove', (e) => {
      if (!press || !round || round.done) return;
      if (!held && Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > DRAG_PX) held = { i: press.i, at: new THREE.Vector3() };
      if (held) {
        toRay(e).ray.intersectPlane(plane, held.at);
        e.stopImmediatePropagation();
      }
    }, true);
    const release = (e) => {
      if (!press) return;
      const p = press;
      press = null;
      if (held) {
        const [dx, dz] = dishPlace(round.seat), [gx, gz] = round.seat.grill;
        const nearDish = Math.hypot(held.at.x - dx, held.at.z - dz) < 0.16;
        const offGrill = Math.hypot(held.at.x - gx, held.at.z - gz) > 0.3 && Math.hypot(held.at.x - dx, held.at.z - dz) < Math.hypot(held.at.x - gx, held.at.z - gz) + 0.1;
        const i = held.i;
        held = null;
        if (nearDish || offGrill) serveSlice(i);
        e?.stopImmediatePropagation();
        return;
      }
      if (performance.now() - p.t < 600) flipSlice(p.i);
      e?.stopImmediatePropagation();
    };
    game.canvas.addEventListener('pointerup', release, true);
    game.canvas.addEventListener('pointercancel', () => { press = null; held = null; }, true);
  }

  // ---- others' grills ----
  const peers = new Map(); // player id → { key, set }
  function syncPeers(dt) {
    const seats = game.interior?.seats;
    const seen = new Set();
    if (seats && game.interior?.store?.workshop === 'grill') {
      for (const [id, p] of game.others.players) {
        const g = !p.hidden && parseGrillSync(p.target?.gr);
        const seat = g && seats[g.seatIndex];
        if (!seat?.grill || seat === round?.seat) continue;
        seen.add(id);
        let pe = peers.get(id);
        if (!pe || pe.key !== g.seatIndex) {
          dropSet(pe?.set);
          pe = { key: g.seatIndex, set: makeSet(seat), fresh: true };
          peers.set(id, pe);
        }
        paintSet(pe.set, g.slices, dt, !pe.fresh);
        pe.fresh = false;
      }
    }
    for (const [id, pe] of peers) if (!seen.has(id)) { dropSet(pe.set); peers.delete(id); }
  }

  let camAt = null, hidMe = false;
  const api = {
    get open() { return !strip.hidden; },
    get grilling() { return !!round && !round.done; },
    peerCount: () => peers.size,
    // For tests (main.js __mk): our slices' state, and flip/serve by number.
    debug: () => round && { done: !!round.done, score: round.grill.score, slices: round.grill.slices.map((s, i) => ({ down: s.down, served: s.served, sides: [...s.sides], at: round.set.slices[i].slice.position.toArray() })) },
    flip: (i) => flipSlice(i),
    serve: (i) => serveSlice(i),
    start: () => { if (!strip.hidden || game.seated?.grill) { api.show(); startRound(); } },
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
      held = null;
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
          round.grill.slices.forEach((s, i) => {
            if (!s.served && s.sides[s.down] >= BURNT && !round.warned.has(i)) { round.warned.add(i); say('burnt'); }
          });
        }
        paintSet(round.set, round.grill.slices, dt, false, held);
      }
      syncPeers(dt);
    },
    state(st) {
      if (round && game.interior) st.gr = grillSync(seatIndex(round.seat), round.grill);
    },
    // While the strip is up: look down over the table from your seat, so
    // you see the meat up close and whoever sits across.
    camera(dt) {
      if (strip.hidden || !game.seated?.grill) { if (hidMe) { game.me.root.visible = true; hidMe = false; } return; }
      const seat = game.seated;
      const [gx, gz, s] = seat.grill;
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
