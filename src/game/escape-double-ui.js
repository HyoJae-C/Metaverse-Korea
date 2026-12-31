// 「범인은 나」's screens: what looking into each thing shows and lets you do,
// the bag and the hand, the recorder (a bar that plays last night back into
// the real rooms), the thief's photo held up against the room, the
// recording of me, the guests and the ending. The frame
// (game/escape-room.js) gives api (see roomApi there); the rules:
// core/escape-double-rules.js; the clips: escape-double-tracks.js; the
// see-through figures: escape-double-ghost.js; the close-ups:
// escape-double-models.js; the rooms: core/escape-double.js.
// Loaded on walking in.
//
// A picked thing is never used by itself: it is taken from the bag into the
// hand and used on a thing (Yozi 2026-12-12). A thing that is shut says only
// what is seen; the 💡 button gives the way.
import { WebGLRenderTarget, SRGBColorSpace, Scene, Color, HemisphereLight, PerspectiveCamera, Box3, Mesh, MeshLambertMaterial, BoxGeometry } from 'three';
import { createCharacter } from '../core/character.js';
import { t as say0, addStrings, getLanguage } from '../core/i18n.js';
import WORDS from '../i18n/escape/double/en.js';
import { PALETTES } from '../data/appearance.js';
import { newsTexture, PLACES, VIEWS, HIDE_PROPS, GUEST_AT, GUEST_RY } from '../core/escape-double.js';
import { SPOTS, PIECES, SLOTS, TOWELS, GUESTS, ACT_S, ACT_KINDS, REC } from '../core/escape-double-rules.js';
import { createGhost, ghostPose } from './escape-double-ghost.js';
import { nightTrack, towelTrack, towelsAt, twoTracks, tripsTrack, recTrack, guestAt, TOWEL_X, TOWEL_END } from './escape-double-tracks.js';
import { DOUBLE_MODELS, live } from './escape-double-models.js';

const CSS = `
.db-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin: 8px 0; align-items: center; }
.db-btn { min-width: 48px; min-height: 48px; border-radius: 12px; border: 2px solid rgba(0,0,0,.15); background: #fff; color: #2a2118; font: inherit; font-weight: 800; font-size: 16px; padding: 6px 12px; cursor: pointer; touch-action: manipulation; }
.db-big { font-size: 28px; text-align: center; font-weight: 800; line-height: 1.3; }
.db-plan { position: relative; width: 243px; height: 256px; margin: 8px auto; background: #3d5257; border: 4px solid #e9dfcd; border-radius: 4px; }
.db-plan i { position: absolute; background: #fbf8f1; border-radius: 3px; opacity: .85; font-style: normal; font-size: 15px; display: grid; place-items: center; }
.db-plan button { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px dashed #ffd43b; background: rgba(0,0,0,.45); color: #fff; font-size: 18px; padding: 0; cursor: pointer; touch-action: manipulation; }
.db-plan button.on { border-style: solid; background: #ffd43b; }
.db-hand { position: fixed; left: 50%; bottom: max(172px, calc(env(safe-area-inset-bottom) + 162px)); transform: translateX(-50%); z-index: 6; background: #2c2118; color: #fff; border-radius: 22px; padding: 6px 6px 6px 14px; font-size: 20px; display: flex; gap: 8px; align-items: center; box-shadow: 0 3px 10px rgba(0,0,0,.4); border: 1px solid #c9a25a; }
@media (pointer: coarse) { .db-hand { bottom: max(258px, calc(env(safe-area-inset-bottom) + 248px)); } }
.db-hand button { border: 0; border-radius: 50%; width: 44px; height: 44px; background: #fff; color: #2c2118; font-size: 16px; cursor: pointer; }
.db-rec { position: fixed; left: 50%; top: max(118px, calc(env(safe-area-inset-top) + 112px)); transform: translateX(-50%); z-index: 6; width: min(94vw, 420px); box-sizing: border-box; background: rgba(24, 20, 17, .9); color: #fff; border-radius: 16px; padding: 6px 8px; border: 1px solid #c9a25a; font-weight: 800; }
body:has(.esc-panel:not([hidden])) .db-hand, body:has(.esc-splash) .db-rec, body:has(.esc-panel:not([hidden])) .db-rec:not(.in) { display: none; }
@media (min-width: 760px) { .db-rec:not(.in) { left: auto; right: 12px; top: max(130px, calc(env(safe-area-inset-top) + 126px)); transform: none; width: 330px; } } /* (beside me, not before what is played back) */
.db-rec.in { position: static; transform: none; width: auto; margin: 8px 0; }
.db-line { display: flex; gap: 6px; align-items: center; }
.db-line button { flex: 0 0 auto; min-width: 44px; height: 44px; border-radius: 12px; border: 0; background: rgba(255,255,255,.16); color: #fff; font: inherit; font-size: 18px; padding: 0 8px; cursor: pointer; touch-action: manipulation; }
.db-line button.on { background: #c9a25a; color: #221a10; }
.db-line button.red { background: #d42f2f; }
.db-line input { flex: 1 1 0; min-width: 60px; height: 44px; accent-color: #ff5a4a; touch-action: none; }
.db-line b { flex: 1 1 auto; font-size: 13px; line-height: 1.2; }
.db-line small { min-width: 34px; text-align: right; font-variant-numeric: tabular-nums; }
.db-find { display: block; width: 100%; aspect-ratio: 4 / 3; border-radius: 10px; margin: 4px 0; background: #000; }
@media (max-height: 520px) { .db-see { display: flex; gap: 8px; align-items: center; justify-content: center; } .db-find { width: auto; height: max(100px, 30vh); } } /* (a phone held sideways: the button stays on the screen) */
`;

const ICON = { recorder: '📼', card: '💳', photo: '🖼️', memory: '💾', turtle: '🐢' };
const HOLDABLE = ['card', 'photo'];
const PIECE_ICON = { chair: '🪑', lamp: '💡', wardrobe: '🚪' };
const CLIP_ICON = { night: '🌙', towel: '🧺', two: '👥', trips: '👜', me: '🙋' };
// The eight guests: every one dressed and combed differently (none of it tells anything).
const GUEST_LOOKS = [
  { shirt: 'mint', pants: 'navy', hair: 'espresso', skin: 'fair', hairStyle: 'bob' }, { shirt: 'butter', pants: 'cocoa', hair: 'black', skin: 'tan', hairStyle: 'short' },
  { shirt: 'lilac', pants: 'olive', hair: 'espresso', skin: 'fair', hairStyle: 'long' }, { shirt: 'sky', pants: 'denim', hair: 'black', skin: 'fair', hairStyle: 'comma' },
  { shirt: 'peach', pants: 'navy', hair: 'espresso', skin: 'tan', hairStyle: 'pony' }, { shirt: 'cream', pants: 'cocoa', hair: 'black', skin: 'fair', hairStyle: 'curly' },
  { shirt: 'leaf', pants: 'denim', hair: 'espresso', skin: 'fair', hairStyle: 'twin' }, { shirt: 'coral', pants: 'olive', hair: 'black', skin: 'tan', hairStyle: 'slick' },
];
const GUARD_LOOK = { model: 'guard-blue', pants: 'navy', shoes: 'black', hair: 'black', skin: 'fair', head: 'cap-black' };
const GUARD_AT = [-2.5, 5.0];

export function createUi(api) {
  const { el, button, hint, has } = api;
  const T = (k, o) => api.t('escape.double.' + k, o);
  if (!document.getElementById('db-css')) { const s = el('style'); s.id = 'db-css'; s.textContent = CSS; document.head.append(s); }
  const div = (cls, ...kids) => { const d = el('div', cls); d.append(...kids.filter((x) => x != null)); return d; };
  const clue = () => api.run()?.clue || {};
  const done = () => api.run()?.done || 0;
  const items = () => clue().items || [];
  const sfx = (name) => api.game.sfx?.[name]?.();
  const btn = (text, fn) => button('db-btn', text, fn);
  const say = (k, o) => hint(T(k, o));
  const built = () => { const b = api.built(); return b?.escape || b; };
  const zone = () => { const p = api.atMe(); return built()?.zoneAt?.(p.x, p.z) || 'lobby'; };
  const dark = () => !!clue().curtain && clue().light === false;
  const once = (text, fn, cls = 'primary') => { const b = button(cls, text, async () => { if (b.disabled) return; b.disabled = true; await fn(); b.disabled = false; }); return b; };
  async function move(what, arg, { ok, bad } = {}) {
    const d = await api.act(what, arg);
    if (d.error === 'wait') api.toast('⏳ ' + T('ui.wait'));
    else if (d.error || d.status === 'stage') { /* (done already, or not open yet: the next look shows it) */ }
    else if (d.right === false || d.wrong) { sfx('bump'); api.toast(d.seen ? '🔦 ' + T('seen.' + d.seen) : bad || T('ui.nothing')); }
    else if (ok) ok(d);
    return d;
  }

  // --- whose face it is ---------------------------------------------------------------
  // Alone, mine. In a team, the face of the one who opened the game, on everyone's screen (2027-01-01):
  // that player's game says so in what it sends to the team (mq: 'me'), and the others take the look from there.
  const mine = () => { const { op, ...look } = api.game.currentLook || api.game.myLook || {}; return look; };
  const friend = () => api.run()?.leader === false; // (not by the names: they leave out whoever gave up)
  let who = { run: null }, told = '', plain = null;
  function meet() {
    const r = api.run();
    if (!r) return;
    if (who.run !== r.id) who = { run: r.id, since: Date.now(), look: null, name: r.names?.[0] || '?' };
    if (!friend()) { words(null); return; }
    const m = api.game.mates?.().find((q) => q.mq === 'me');
    if (m?.look) { const { op, ...look } = m.look; who.look = look; who.name = m.name || who.name; } // (kept if that one leaves)
    words(who.name);
  }
  // → a look; null while the friend's has not come yet (after a while: mine, rather than nobody's)
  const tone = () => (!friend() ? mine() : who.look || (Date.now() - (who.since || 0) > 10000 ? mine() : null));
  // A friend reads "Ann's face", not "my face": the lines escape.double.with.* put over the plain ones, and back again (null).
  function words(name) {
    const lang = getLanguage(), key = name == null ? '' : lang + '|' + name;
    if (key === told) return;
    told = key;
    if (plain) { addStrings(plain); plain = null; }
    if (name == null) return;
    const W = 'escape.double.with.', was = {}, now = {};
    for (const k of Object.keys(WORDS)) if (k.startsWith(W)) { const to = 'escape.double.' + k.slice(W.length); was[to] = say0(to); now[to] = say0(k, { name }); }
    plain = { [lang]: was };
    addStrings({ [lang]: now });
  }

  // --- the hand ---------------------------------------------------------------------
  let hand = null, chip = null;
  function showHand() {
    if (hand && (!items().includes(hand) || !api.playing())) hand = null;
    if (!hand) { chip?.remove(); chip = null; return; }
    if (!chip) { chip = div('db-hand'); document.body.append(chip); }
    if (chip.dataset.k === hand) return;
    chip.dataset.k = hand;
    const x = button('', '✕', () => { hand = null; showHand(); drawBar(); });
    x.setAttribute('aria-label', T('ui.putBack'));
    chip.replaceChildren(div(null, '✋ ' + ICON[hand]), x);
  }
  const take = (k) => () => { hand = k; sfx('tap'); showHand(); api.close(); drawBar(); if (k === 'photo') api.toast('🖼️ ' + T('ui.photoHow')); };
  async function useHere(id) {
    if (hand === 'card' && id === 'waydoor' && !clue().door) return move('door', { hand }, { ok: () => { sfx('door'); hand = null; showHand(); api.toast('🚪 ' + T('ui.wayOpen')); api.close(); } });
    sfx('bump'); api.toast((ICON[hand] || '✋') + ' ' + T(hand === 'photo' ? 'ui.photoHow' : 'ui.noUse'));
    return null;
  }

  // --- the recorder -----------------------------------------------------------------
  const rec = { clip: null, t: 0, play: true, key: '', ghosts: [], end: 1 };
  function clips() {
    const n = done(), c = clue(), out = [];
    if (has(n, 0)) out.push('night');
    if (has(n, 1)) out.push('towel');
    if (c.mem) out.push('two', 'trips');
    if (c.rec) out.push('me');
    return out;
  }
  function tracksOf(k) {
    const c = clue();
    if (k === 'night') return [['mine', nightTrack(c.was)]];
    if (k === 'towel') return [['other', towelTrack()]];
    if (k === 'two') { const [a, b] = twoTracks(c.acts, c.slip); return [['mine', a], ['other', b]]; }
    if (k === 'trips') return [['other', tripsTrack(c.tour, c.hide)]];
    if (k === 'me') return [['mine', recTrack(c.rec)]];
    return [];
  }
  function clearGhosts() { for (const g of rec.ghosts) g.dispose(); rec.ghosts = []; for (const m of towelMeshes) m.removeFromParent(); }
  let towelMeshes = [], towelCard = null;
  function play(k, from = 0) {
    if (rec.clip !== k) { rec.clip = k; rec.key = ''; }
    rec.t = from; rec.play = true;
    load(); drawBar();
  }
  // The figures of the clip chosen, made once for each run and clip.
  function load() {
    const b = built(), k = rec.clip, look = tone() || mine(), key = k ? `${api.run()?.id}|${k}|${JSON.stringify(look)}|${k === 'me' ? JSON.stringify(clue().rec) : ''}` : '';
    if (key === rec.key) return;
    clearGhosts();
    rec.key = key;
    if (!k || !b?.upstairs) return;
    rec.ghosts = tracksOf(k).map(([tint, keys]) => { const g = createGhost(look, keys, { tint }); b.upstairs.add(g.root); return g; });
    rec.end = k === 'towel' ? TOWEL_END : k === 'two' ? ACT_KINDS.length * ACT_S - 0.02 : rec.ghosts[0].end;
    if (k === 'towel') {
      const m = () => new MeshLambertMaterial({ color: '#8fe6ff', transparent: true, opacity: 0.72, emissive: '#2a7f99', emissiveIntensity: 0.35 });
      towelMeshes = [0, 1, 2].map(() => new Mesh(new BoxGeometry(0.34, 0.6, 0.04), m()));
      towelCard = new Mesh(new BoxGeometry(0.13, 0.08, 0.012), new MeshLambertMaterial({ color: '#e3b341', emissive: '#a87818' }));
      towelMeshes.push(towelCard); b.upstairs.add(...towelMeshes);
    }
  }
  function placeTowels() {
    if (rec.clip !== 'towel' || !towelCard || !clue().towels) return;
    const w = towelsAt(clue().towels, rec.t), x = (i) => TOWEL_X[0] + (TOWEL_X[2] - TOWEL_X[0]) * i / 2;
    w.towels.forEach((q, i) => towelMeshes[i].position.set(x(q.at), 1.28 - Math.max(0, -q.out) * 0.5, 1.68 + Math.max(0, q.out) * 0.32));
    towelCard.visible = w.cardIn > 0;
    towelCard.position.set(towelMeshes[w.card].position.x, 1.3 + w.cardIn * 0.5, 1.72);
  }
  const stamp = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let bar = null, inner = null; // (the bar over the room; the same, in an open panel)
  const bars = () => [bar, inner].filter((x) => x?.box);
  function controls(host) {
    const list = clips(), line1 = div('db-line'), line2 = div('db-line');
    for (const k of list) { const b = button(k === rec.clip ? 'on' : '', CLIP_ICON[k], () => { sfx('tock'); play(k); }); b.dataset.clip = k; b.title = T('clip.' + k); b.setAttribute('aria-label', T('clip.' + k)); line1.append(b); }
    line1.append(el('b', null, rec.clip ? T('clip.' + rec.clip) : T('ui.pickClip')));
    const range = el('input'), time = el('small', null, '0:00'), pp = button('', rec.play ? '⏸' : '▶', () => { rec.play = !rec.play; sfx('tock'); drawBar(); });
    range.type = 'range'; range.min = 0; range.max = 1000; range.step = 1; range.value = 0; range.setAttribute('aria-label', T('ui.dial'));
    range.addEventListener('input', () => { rec.play = false; rec.t = range.value / 1000 * rec.end; pp.textContent = '▶'; });
    line2.append(pp, range, time);
    if (rec.clip === 'two' && api.ready(4)) { const s = button('red', '📸', () => shoot()); s.dataset.shot = '1'; s.setAttribute('aria-label', T('ui.shot')); line2.append(s); }
    host.append(line1);
    if (rec.clip) host.append(line2);
    return { range, time };
  }
  async function shoot() {
    rec.play = false; sfx('shutter'); drawBar();
    await move('shot', { t: Math.round(Math.min(rec.t, ACT_KINDS.length * ACT_S - 0.02) * 100) / 100 }, { bad: T('ui.shotBad') });
  }
  function drawBar() {
    const on = api.playing() && has(done(), 0) && zone() !== 'lobby'; // (what it plays is all upstairs)
    if (!on) { bar?.box.remove(); bar = null; inner = null; return; }
    if (!bar) { bar = { box: div('db-rec') }; document.body.append(bar.box); }
    for (const h of bars()) {
      const kids = el('div'), k = controls(kids);
      Object.assign(h, k);
      if (h === bar) {
        if (hand === 'photo' && zone() === 'r1107') finder(kids);
        if (api.ready(6)) kids.append(recorder());
      }
      h.box.replaceChildren(kids);
    }
  }

  // --- the photo held up against the room --------------------------------------------
  const FW = 200, FH = 150;
  let rt = null, roomPic = null, roomKey = '', roomView = null, find = null, findAt = 0;
  function readSnap(x, z) {
    const b = built(), r = api.game.renderer;
    if (!r || !b?.snap) return null;
    rt ||= new WebGLRenderTarget(FW, FH, { colorSpace: SRGBColorSpace });
    const mates = [api.game.me?.root, ...rec.ghosts.map((g) => g.root), ...towelMeshes, guard?.root, ...(api.game.mates?.() || []).flatMap((m) => [m.root, m.pet])]; // (nobody is in the photo, my friends neither)
    b.snap(r, rt, x, z, mates);
    const px = new Uint8Array(FW * FH * 4), img = new ImageData(FW, FH);
    r.readRenderTargetPixels(rt, 0, 0, FW, FH, px);
    for (let y = 0; y < FH; y++) img.data.set(px.subarray((FH - 1 - y) * FW * 4, (FH - y) * FW * 4), y * FW * 4);
    return img;
  }
  // The photo itself, drawn from where the game says it was taken (the furniture as last night).
  function takeRoomPhoto() {
    const c = clue(), key = api.run()?.id + '|' + c.view;
    if (c.view == null || roomKey === key || zone() === 'lobby') return;
    const img = readSnap(...VIEWS[c.view]);
    if (!img) return;
    roomKey = key; roomView = img; roomPic = el('canvas'); roomPic.width = FW; roomPic.height = FH;
    roomPic.getContext('2d').putImageData(img, 0, 0);
    live.room = roomPic;
  }
  function finder(host) {
    const cv = el('canvas', 'db-find'); cv.width = FW; cv.height = FH; find = cv; findAt = 0;
    const here = once('📍 ' + T('ui.here'), match);
    here.dataset.here = '1';
    host.append(div('db-see', cv, div('db-row', here)));
  }
  async function match() {
    const p = api.atMe(); let best = 0, bd = Infinity;
    VIEWS.forEach(([x, z], i) => { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } });
    if (bd > 0.65) { sfx('bump'); api.toast('🖼️ ' + T('ui.noMatch')); return null; }
    return move('match', { hand: 'photo', i: best }, { ok: () => { hand = null; showHand(); find = null; drawBar(); }, bad: T('ui.noMatch') });
  }
  function tickFinder(now) {
    if (!find?.isConnected || !roomPic || now - findAt < 180) return;
    findAt = now;
    const p = api.atMe(), img = readSnap(p.x, p.z), g = find.getContext('2d');
    if (!img) return;
    // (the photo over what I see from here, half through: when the two agree the picture is sharp)
    const a = roomView.data, d = img.data;
    for (let i = 0; i < d.length; i += 4) { d[i] = (d[i] + a[i]) >> 1; d[i + 1] = (d[i + 1] + a[i + 1]) >> 1; d[i + 2] = (d[i + 2] + a[i + 2]) >> 1; }
    g.putImageData(img, 0, 0);
  }

  // --- the recording of me -------------------------------------------------------------
  let taking = null;
  function recorder() {
    const line = div('db-line');
    if (taking) { line.append(el('b', null, `🔴 ${T('ui.recording')} ${Math.max(0, Math.ceil((REC.n - taking.pts.length) * REC.step))}`)); taking.label = line.lastChild; return line; }
    const b = button('red', '⏺', startTaking); b.dataset.rec = '1'; b.setAttribute('aria-label', T('ui.record'));
    line.append(b, el('b', null, T('ui.record')));
    return line;
  }
  function startTaking() {
    if (zone() !== 'r1107') { sfx('bump'); api.toast('🔴 ' + T('ui.recordWhere')); return; }
    rec.clip = null; load(); sfx('tock');
    taking = { pts: [], at: 0 };
    drawBar();
  }
  function tickTaking(now) {
    if (!taking || now - taking.at < REC.step * 1000) return;
    taking.at = now;
    const p = api.atMe();
    taking.pts.push([Math.round(p.x * 100) / 100, Math.round(p.z * 100) / 100]);
    if (taking.label) taking.label.textContent = `🔴 ${T('ui.recording')} ${Math.max(0, Math.ceil((REC.n - taking.pts.length) * REC.step))}`;
    if (taking.pts.length < REC.n) return;
    const { pts } = taking;
    taking = null;
    move('record', { pts }, { ok: () => { sfx('reveal'); api.toast('🙋 ' + T('ui.recorded')); play('me'); } }).then(drawBar);
  }

  // --- people: the guard, the guests ---------------------------------------------------
  let guard = null, guests = null;
  function people(n) {
    const b = built();
    if (!b?.upstairs) return;
    const wantGuard = has(n, 4) && has(n, 5);
    if (wantGuard && !guard) { guard = createCharacter(GUARD_LOOK); guard.root.position.set(GUARD_AT[0], 0, GUARD_AT[1]); guard.root.rotation.y = Math.PI; b.upstairs.add(guard.root); }
    if (!wantGuard && guard) { guard.root.removeFromParent(); guard = null; }
    if (has(n, 6) && !guests && clue().guests) {
      guests = clue().guests.map((g, i) => {
        const ch = createCharacter(GUEST_LOOKS[i]), me = { ch, g, i, now: { pose: null } };
        ch.root.position.set(GUEST_AT[i][0], 0, GUEST_AT[i][1]); ch.root.rotation.y = GUEST_RY[i];
        ch.setMoves(() => ghostPose(me.now, clock));
        b.down.add(ch.root);
        return me;
      });
    }
    if (!has(n, 6) && guests) clearGuests();
  }
  function clearGuests() { for (const q of guests || []) q.ch.root.removeFromParent(); guests = null; }
  let caught = false;
  function tickPeople(dt) {
    const z = zone(), b = built();
    if (guard && z !== 'lobby') guard.animate(dt, 0);
    if (!guests || z !== 'lobby') return;
    for (const q of guests) {
      q.now = caught && q.i === caught.i ? { pose: 'stretch' } : caught ? { pose: null } : guestAt(q.g, q.i, clock);
      q.ch.animate(dt, 0);
      const cup = b.cups[q.i], ry = GUEST_RY[q.i], up = q.now.pose === 'drink' ? 1 : 0, sx = q.g.left ? 1 : -1;
      q.up = (q.up || 0) + (up - (q.up || 0)) * Math.min(1, dt * 7);
      // (raised, the cup is before the face on the side of the hand that has it; +x of a figure is its left)
      const [gx, gz] = GUEST_AT[q.i], fx = gx + Math.sin(ry) * 0.36 + Math.cos(ry) * 0.16 * sx, fz = gz + Math.cos(ry) * 0.36 - Math.sin(ry) * 0.16 * sx;
      cup.m.position.set(cup.x + (fx - cup.x) * q.up, 0.58 + 0.12 * q.up, cup.z + (fz - cup.z) * q.up);
    }
  }

  // --- every frame ----------------------------------------------------------------------
  let clock = 0, last = 0, raf = 0, wasZone = null;
  function frame(now) {
    raf = 0;
    const b = built();
    if (!b?.upstairs || !(api.playing() || caught)) { stop(); return; }
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now; clock += dt;
    const z = zone();
    if (z !== wasZone) { wasZone = z; drawBar(); takeRoomPhoto(); }
    if (rec.clip && rec.ghosts.length) {
      if (rec.play) { rec.t += dt; if (rec.t >= rec.end) rec.t = 0; }
      live.t = rec.clip === 'towel' ? rec.t : TOWEL_END;
      if (z !== 'lobby') { for (const g of rec.ghosts) g.at(Math.min(rec.t, rec.end), rec.play ? dt : 0.02); placeTowels(); }
      for (const h of bars()) { if (document.activeElement !== h.range || rec.play) h.range.value = Math.round(rec.t / rec.end * 1000); h.time.textContent = stamp(rec.t); }
    }
    tickPeople(dt); tickTaking(now); tickFinder(now);
  }
  function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; clearGhosts(); rec.key = ''; rec.clip = null; clearGuests(); guard?.root.removeFromParent(); guard = null; taking = null; find = null; caught = false;
    bar?.box.remove(); bar = null; inner = null;
    rt?.dispose(); rt = null; roomKey = '';
  }

  // --- my face: on the news, on the thief's board -----------------------------------------
  let faced = '', clueLast = null, barKey = '';
  async function faces() {
    const r = api.game.renderer, b = built(), look = tone(), key = JSON.stringify(look);
    if (!look || !r || !b?.rooms || faced === key + b.scene.uuid) return;
    const stamp0 = (faced = key + b.scene.uuid);
    const s = new Scene(), ch = createCharacter(look), shots = [];
    s.background = new Color('#c9d6df'); s.add(new HemisphereLight(0xffffff, 0x999999, 3), ch.root);
    try {
      await ch.ready;
      if (faced !== stamp0) return; // (another face came meanwhile)
      ch.shadow.visible = false;
      for (let i = 0; i < 12; i++) ch.animate(0.05, 0);
      ch.root.updateMatrixWorld(true);
      const top = new Box3().setFromObject(ch.root).max.y, W = 200, H = 190, t = new WebGLRenderTarget(W, H, { colorSpace: SRGBColorSpace }), px = new Uint8Array(W * H * 4);
      for (const [a, d, y, at] of [[0.1, 1.75, 0.76, 0.7], [0.9, 2.4, 0.8, 0.6], [-0.7, 1.9, 0.7, 0.6], [2.6, 2.8, 1, 0.6], [-1.9, 2.5, 0.9, 0.6], [0.5, 3, 1.3, 0.6], [3.5, 2.2, 0.8, 0.6]]) {
        const c = new PerspectiveCamera(32, W / H, 0.1, 20);
        c.position.set(Math.sin(a) * d, top * y, Math.cos(a) * d); c.lookAt(0, top * at, 0);
        const back = r.getRenderTarget();
        r.setRenderTarget(t); r.clear(); r.render(s, c); r.readRenderTargetPixels(t, 0, 0, W, H, px); r.setRenderTarget(back);
        const cv = el('canvas'), g = (cv.width = W, cv.height = H, cv.getContext('2d')), img = g.createImageData(W, H);
        for (let q = 0; q < H; q++) img.data.set(px.subarray((H - 1 - q) * W * 4, (H - q) * W * 4), q * W * 4);
        g.putImageData(img, 0, 0); shots.push(cv);
      }
      t.dispose();
    } catch { return; } // (no picture: the news has its plain ground)
    live.faces = shots.slice(1); live.mine = shots[0];
    const hex = (p, id) => (PALETTES[p]?.[id] != null ? '#' + PALETTES[p][id].toString(16).padStart(6, '0') : null);
    const words = { tag: T('news.tag'), line: T('news.line') };
    built()?.rooms?.photos({ news: newsTexture(shots[0], words), pictures: live.faces, wear: { shirt: hex('shirt', look.shirt), pants: hex('pants', look.pants), hair: hex('hair', look.hair) } });
    built()?.news?.(newsTexture(shots[0], words));
  }

  // --- the views ------------------------------------------------------------------------
  const inBar = () => { inner = { box: div('db-rec in') }; const h = inner; queueMicrotask(() => { if (inner === h) drawBar(); }); return h.box; };
  function spotView(id) {
    return () => {
      if (has(done(), 0) || !dark() || clue().spot !== id) return [];
      const b = once('🔴 ' + T('ui.catch'), () => move('find', { id }, { ok: () => { sfx('reveal'); api.close(); play('night'); } })); b.dataset.find = id;
      return [say('ui.dot'), div('db-row', b)];
    };
  }
  // The room from above, with a mark at each place the piece can stand: tap one and it is pushed there.
  function planView(piece) {
    return () => {
      if (has(done(), 1)) return [say('ui.pushDone')];
      if (!api.ready(1)) return [say('ui.pushEarly')];
      const S = 32, plan = div('db-plan'), at = clue().at || {};
      const put = (u, z, w, d, text) => { const i = el('i', null, text || ''); Object.assign(i.style, { left: (7.6 - u - w / 2) * S + 'px', top: (z + 4 - d / 2) * S + 'px', width: w * S + 'px', height: d * S + 'px' }); plan.append(i); };
      put(6.35, -1.2, 2.3, 2.1, '🛏️'); put(0.35, -2.1, 0.6, 2, '📺'); put(3.1, -2.7, 0.8, 0.8, '🫖'); put(3.5, -3.92, 4.2, 0.16); put(6.15, 2.8, 2.8, 2.3, '🛁'); put(2.5, 3.9, 1.1, 0.2);
      PLACES[piece].slice(0, SLOTS[piece]).forEach((q, i) => {
        const here = (at[piece] || 0) === i, b = button(here ? 'on' : '', here ? PIECE_ICON[piece] : '', () => push(piece, i));
        Object.assign(b.style, { left: (7.6 - Math.max(0.6, q.u)) * S + 'px', top: (q.z + 4) * S + 'px' }); b.dataset.to = String(i); b.setAttribute('aria-label', T('ui.place', { n: i + 1 }));
        plan.append(b);
      });
      return [say('ui.push'), plan];
    };
  }
  async function push(piece, to) {
    if ((clue().at?.[piece] || 0) === to) return;
    sfx('scrape');
    await move('push', { piece, to });
    if (!has(done(), 1)) api.redraw();
  }
  // Never left standing inside what was pushed, by me or by a friend.
  let stood = null;
  function stepAside(at) {
    const was = stood, p = api.atMe();
    stood = { ...at };
    if (was && PIECES.some((k) => { const g = PLACES[k][at?.[k] || 0]; return (was[k] || 0) !== (at?.[k] || 0) && Math.hypot(p.x + g.u, p.z - g.z) < 0.95; })) api.game.warp?.(-2.9, 0.2, 0);
  }
  function towelView() {
    if (!has(done(), 1)) return [];
    if (has(done(), 2)) return [say('ui.towelDone')];
    if (rec.clip !== 'towel') play('towel');
    return [inBar(), say('ui.towel'), div('db-row', ...Array.from({ length: TOWELS }, (_, i) => { const b = btn(['⬅️', '⏺️', '➡️'][i], async () => { sfx('cloth'); await move('towel', { i }, { ok: () => { sfx('reveal'); api.toast('💳 ' + T('ui.gotCard')); }, bad: T('ui.towelBad') }); }); b.dataset.towel = String(i); b.setAttribute('aria-label', T('ui.towelN', { n: i + 1 })); return b; }))];
  }
  function photosView() {
    if (!api.ready(3)) return [];
    if (items().includes('photo')) return [say('ui.photoTaken')];
    const b = once('🖼️ ' + T('ui.takePhoto'), () => move('take', {}, { ok: () => { sfx('tap'); api.toast('🎒 ' + T('ui.gotPhoto')); } })); b.dataset.take = 'photo';
    return [say('ui.photos'), div('db-row', b)];
  }
  function hideView(i) {
    return () => {
      if (has(done(), 5)) return [say(clue().hide === i ? 'ui.searchDone' : 'ui.nothing')];
      if (!api.ready(5) || !clue().mem) return [];
      const b = once('🔎 ' + T('ui.search'), () => { sfx('cloth'); return move('search', { i }, { ok: () => { sfx('reveal'); }, bad: T('ui.searchBad') }); }); b.dataset.search = String(i);
      return [div('db-row', b)];
    };
  }
  function hideBreath() {
    if (has(done(), 6)) return [say('ui.hideDone')];
    if (!api.ready(6)) return [];
    const b = once('🤫 ' + T('ui.hide'), () => move('hide', { room: 'other' }, { ok: () => sfx('door') })); b.dataset.hide = '1';
    return [say('ui.hideHow'), div('db-row', b)];
  }
  const guestView = (i) => () => {
    if (!api.ready(7)) return [];
    const b = once('☝️ ' + T('ui.accuse'), () => move('accuse', { i }, { bad: T('ui.accuseBad') })); b.dataset.guest = String(i);
    return [say('ui.accuseHow'), div('db-row', b)];
  };
  const toggle = (what, on, text) => { const b = once(text, () => { sfx(what === 'curtain' ? 'cloth' : 'tock'); return move(what, { on }, { ok: () => api.redraw() }); }); b.dataset.set = what; return div('db-row', b); };
  const HOLDS = {
    curtain: () => [toggle('curtain', !clue().curtain, clue().curtain ? '🌤️ ' + T('ui.curtainOpen') : '🌑 ' + T('ui.curtainShut'))],
    switch: () => { const on = clue().light !== false; return [toggle('light', !on, on ? '🌑 ' + T('ui.lightOff') : '💡 ' + T('ui.lightOn'))]; },
    ...Object.fromEntries(SPOTS.map((k) => [k, spotView(k)])), ...Object.fromEntries(PIECES.map((k) => [k, planView(k)])),
    towels: towelView, photos: photosView, ...Object.fromEntries(HIDE_PROPS.map((k, i) => [k, hideView(i)])), ...Object.fromEntries(Array.from({ length: GUESTS }, (_, i) => ['g' + i, guestView(i)])),
    waydoor: () => [say(clue().door ? 'ui.wayIsOpen' : 'ui.reader')], waydoor2: hideBreath,
    mydoor: () => (api.ready(6) ? [say('ui.guard')] : has(done(), 6) ? [say('ui.guardStands')] : []),
    door2: () => [say(has(done(), 6) ? 'ui.door2Open' : 'ui.door2')],
  };
  // What stands before me now: the way behind the wardrobe only once it is bare, the guests only in the last step.
  const shown = (q) => (q.id === 'waydoor' ? !!clue().at?.wardrobe : /^g\d$/.test(q.id) ? has(done(), 6) : q.id === 'board' ? false : true);
  const LACKS = { door: ['waydoor'], board: ['photos'], mem: ['bag'], record: ['mydoor'], darkness: ['curtain', 'switch'] };
  function lacks(k, r) {
    const c = r?.clue || {}, it = c.items || [];
    if (k === 3) return !c.door ? 'door' : !it.includes('photo') ? 'board' : null;
    if (k === 4 || k === 5) return c.mem ? null : 'mem';
    if (k === 6) return !c.rec ? 'record' : !(c.curtain && c.light === false) ? 'darkness' : null;
    return null;
  }

  const tune = {
    id: 'escape-double', bpm: 84, swing: 1.3,
    chords: [[45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 53, 59], [40, 47, 50, 56]], pad: true,
    bass: [33, 29, 31, 28], bassHits: [[0, 0, 2], [5, 1, 1]], kick: [0], snare: [], rim: [2, 6], hat: null,
    scale: [69, 71, 72, 76, 77, 81], melodyFrom: 4, melody: 0.24, lead: 'pluck',
  };
  const rush = { ...tune, id: 'escape-double-rush', bpm: 128, kick: [0, 4], rim: [2, 3, 6, 7], melody: 0.34, melodyFrom: 0 };

  return {
    models: DOUBLE_MODELS, tune, rush, ownInspect: true,
    closeup(id, r, on) {
      const n = r?.state === 'clear' ? 255 : on ? r?.done || 0 : 0, c = on ? r?.clue || {} : {}, eye = on && !has(n, 0) && !!c.curtain && c.light === false && c.spot === id;
      const out = { open: false };
      if (id === 'curtain') out.data = { on: !!c.curtain };
      if (id === 'switch') out.data = { on: c.light !== false };
      if (SPOTS.includes(id)) out.data = { eye, gone: has(n, 0) && c.spot === id };
      if (PIECES.includes(id)) out.data = { on: id, pieces: Object.fromEntries(PIECES.map((k) => [k, PLACES[k][c.at?.[k] || 0]])) };
      if (id === 'towels') { out.open = has(n, 2); if (c.towels) out.data = has(n, 2) ? { at: c.towels.swaps.reduce((p, [a, b]) => (p === a ? b : p === b ? a : p), c.towels.card) } : { towels: c.towels }; }
      if (id === 'waydoor') out.open = !!c.door;
      if (id === 'photos') { out.open = (c.items || []).includes('photo') || has(n, 3); out.data = { faces: live.faces.length, room: roomKey }; }
      if (HIDE_PROPS.includes(id)) out.open = has(n, 5) && c.hide === HIDE_PROPS.indexOf(id);
      if (id === 'mydoor') out.data = { guard: has(n, 4) && has(n, 5) };
      if (id === 'wig') { const h = PALETTES.hair?.[tone()?.hair]; out.data = { hair: h != null ? '#' + h.toString(16).padStart(6, '0') : '#3a2a22' }; }
      if (id === 'stand') out.open = r?.state === 'clear';
      return out;
    },
    holds(id) {
      inner = null;
      showHand();
      const own = HOLDS[id] ? HOLDS[id]() : [];
      if (!hand) return own;
      const use = button('primary', `✋ ${ICON[hand]} ${T('ui.use')}`, () => useHere(id));
      use.dataset.use = hand;
      return [div('db-row', use), ...own];
    },
    bag(r, item) {
      const it = r.clue?.items || [];
      for (const k of it) {
        const kids = [hint(T('item.' + k + '.text'))];
        if (HOLDABLE.includes(k)) { const b = button('primary', '✋ ' + T('ui.hold'), take(k)); b.dataset.hand = k; kids.push(b); }
        if (k === 'memory') { const b = once('📼 ' + T('ui.load'), () => move('load', {}, { ok: () => { sfx('reveal'); api.toast('📼 ' + T('ui.loaded')); api.close(); play('two'); } })); b.dataset.load = '1'; kids.push(b); }
        item(ICON[k], k, ...kids);
      }
      // (the thief's habits, as they were seen: two pictures)
      if (has(r.done, 4)) item('🫲', 'habit1', hint(T('item.habit1.text')));
      if (has(r.done, 5)) item('💫', 'habit2', hint(T('item.habit2.text')));
      return it.length > 0;
    },
    action(p) {
      const L = api.layout(), z = zone();
      if (!L) return null;
      const near = (q, d) => Math.hypot(p.x - q.x, p.z - q.z) < d;
      if (z === 'hall' && near(L.lift, 1.7)) return { key: 'db-down', label: '🛗 ' + T('ui.toLobby'), run: () => { api.close(); sfx('door'); api.game.warp?.(L.lobby.x, L.lobby.z, L.lobby.ry); } };
      if (z === 'lobby' && near({ x: 0, z: L.walls[0] }, 1.3)) return { key: 'db-up', label: '🛗 ' + T('ui.toRooms'), run: () => { api.close(); sfx('door'); api.game.warp?.(L.lift.x - 0.6, L.lift.z, -Math.PI / 2); } };
      return api.inspect(p, shown);
    },
    dress(b0, r, { playing }) {
      const b = b0.escape || b0, c = r?.clue || {};
      showHand();
      if (r?.state === 'clear') { bar?.box.remove(); bar = null; return; } // (the finale sets the stage)
      if (!playing) {
        hand = null; stop(); stood = null;
        if (r?.state !== 'fail') words(null); // (the last screen still speaks of my friend)
        if (zone() !== 'lobby') { const L = b.layout; api.game.warp?.(L.out.x, L.out.z, 0); } // (a game that ended while I was upstairs)
        b.set({ curtain: false, light: true, spot: null, at: { chair: 0, lamp: 0, wardrobe: 0 }, way: false, ajar: false, door: { mine: false, other: false }, guests: false });
        return;
      }
      const n = r.done;
      clueLast = c;
      meet(); faces();
      b.set({
        curtain: !!c.curtain, light: c.light !== false, spot: has(n, 0) ? null : c.spot || null, at: c.at, way: !!c.door,
        ajar: has(n, 4) && has(n, 5) && !has(n, 6), door: { mine: has(n, 6), other: has(n, 6) }, guests: has(n, 6),
      });
      stepAside(c.at); people(n); start(); takeRoomPhoto();
      if (rec.clip && !clips().includes(rec.clip)) rec.clip = null;
      if (!rec.clip && !taking && has(n, 0)) rec.clip = clips().at(-1);
      load();
      const key = n + '|' + clips() + '|' + rec.clip + '|' + hand;
      if (key !== barKey || !bar) { barKey = key; drawBar(); }
    },
    // Caught: the guest's hands go up, the lobby's television changes its mind about me.
    finale(finish) {
      const i = (clueLast?.guests || []).findIndex((g) => g.left && g.neck), b = built();
      api.close(); bar?.box.remove(); bar = null;
      caught = { i }; start();
      sfx('reveal');
      api.toast('👮 ' + T('ui.caught'));
      setTimeout(() => { b?.news?.(newsTexture(live.mine, { tag: T('news.tag'), line: T('news.hero'), hero: true })); api.game.warp?.(4.6, 16.4, Math.PI / 2); api.toast('📺 ' + T('ui.hero')); }, 2400); // (before the television: what it says now)
      setTimeout(() => { caught = false; const L = api.layout(); if (L) api.game.warp?.(L.out.x, L.out.z, 0); finish(); }, 6400);
    },
    solved(k) {
      sfx(k === 6 ? 'door' : 'reveal');
      if (k === 7) return true;
      api.toast('✓ ' + T('next.' + k));
      if ([0, 2, 3, 5].includes(k)) setTimeout(() => api.toast('🎒 ' + T('ui.bagCheck')), 2600);
      return true;
    },
    // What a step still lacks comes first (the way next door, the photo, the memory, a recording, the dark).
    hintProps: (k, level, r) => LACKS[lacks(k, r)] || [level > 1 && dark() ? SPOTS : ['curtain', 'switch', ...(dark() ? SPOTS : [])], PIECES, ['towels'], ['photos'], [], HIDE_PROPS, ['waydoor2'], Array.from({ length: GUESTS }, (_, i) => 'g' + i)][k] || [],
    hintWhere: (k, r) => { const w = lacks(k, r); return w ? T('ui.where.' + w) : k === 3 ? T('ui.where.photo') : k === 4 ? T('ui.where.two') : ''; },
    reveal(k, a) {
      if (k === 0) return div('db-big', '🌑 ' + T('spot.' + a));
      if (k === 1) return div('db-big', PIECES.map((x) => PIECE_ICON[x] + ' ' + T('place.' + x + '.' + a[x])).join(' · '));
      if (k === 2) return div('db-big', ['⬅️', '⏺️', '➡️'][a]);
      if (k === 3) return div('db-big', '📍 ' + T('view.' + a));
      if (k === 4) return div('db-big', `📸 ${stamp(a * ACT_S + 1)} ~ ${stamp(a * ACT_S + 3)}`);
      if (k === 5) return div('db-big', T('hide.' + a));
      if (k === 7) return div('db-big', T('guest.' + a));
      return el('div', 'esc-read', T('ui.do.' + k));
    },
    // Two or more: told sooner what a friend did; and mine is the face, for my friends' screens.
    pollMs: (r) => ((r.names?.length || 1) > 1 ? 1500 : 0),
    get mq() { const r = api.run(); return r?.leader && (r.names?.length || 1) > 1 ? 'me' : null; },
    leave() { hand = null; chip?.remove(); chip = null; stop(); words(null); stood = null; },
    // (tests)
    get face() { return { look: tone(), drawn: faced, name: who.name }; }, ghostAt: () => rec.ghosts[0]?.root.position.toArray(),
    rec: { get clip() { return rec.clip; }, get t() { return rec.t; }, seek(t) { rec.t = t; rec.play = false; }, play, get end() { return rec.end; } },
    get finding() { return !!find?.isConnected && !!roomPic; },
  };
}
